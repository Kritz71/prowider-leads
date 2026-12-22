import { prisma } from "@/lib/db";

type ProviderRow = { id: number; used: number; monthlyQuota: number; active: boolean; cycle: string };

export async function allocateLead(leadId: string) {
  const month = new Date().toISOString().slice(0, 7);

  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.findUniqueOrThrow({ where: { id: leadId } });

    // Lock the service so only one request at a time moves its rotation
    const [service] = await tx.$queryRaw<{ lastProviderId: number }[]>`
      SELECT "lastProviderId" FROM "Service" WHERE id = ${lead.serviceId} FOR NO KEY UPDATE`;

    // Lock the providers, always in id order, to avoid deadlocks
    const providers = await tx.$queryRaw<ProviderRow[]>`
      SELECT id, used, "monthlyQuota", active, cycle FROM "Provider"
      WHERE id IN (SELECT "providerId" FROM "ProviderService" WHERE "serviceId" = ${lead.serviceId})
      ORDER BY id FOR NO KEY UPDATE`;

    // Check again now that we hold the lock, so a retry cannot assign twice
    const current = await tx.lead.findUniqueOrThrow({ where: { id: leadId } });
    if (current.status === "ALLOCATED") return current;

    const links = await tx.providerService.findMany({ where: { serviceId: lead.serviceId } });
    const mandatoryIds = links.filter((l) => l.isMandatory).map((l) => l.providerId);

    const eligible = (p: ProviderRow) =>
      p.active && (p.cycle === month ? p.used : 0) < p.monthlyQuota;

    const pending = (reason: string) =>
      tx.lead.update({ where: { id: leadId }, data: { pendingReason: reason } });

    const mandatory = providers.filter((p) => mandatoryIds.includes(p.id));
    const blocked = mandatory.find((p) => !eligible(p));
    if (blocked) {
      return pending(`Provider ${blocked.id} is ${blocked.active ? "out of quota" : "inactive"}`);
    }

    // Round robin: start after the provider chosen last time
    const pool = providers.filter((p) => !mandatoryIds.includes(p.id));
    const ordered = [
      ...pool.filter((p) => p.id > service.lastProviderId),
      ...pool.filter((p) => p.id <= service.lastProviderId),
    ];
    const needed = 3 - mandatory.length;
    const picked = ordered.filter(eligible).slice(0, needed);
    if (picked.length < needed) return pending("Not enough eligible providers");

    for (const p of [...mandatory, ...picked]) {
      await tx.assignment.create({
        data: { leadId, providerId: p.id, notification: { create: {} } },
      });
      await tx.provider.update({
        where: { id: p.id },
        data: { used: p.cycle === month ? p.used + 1 : 1, cycle: month },
      });
    }

    await tx.service.update({
      where: { id: lead.serviceId },
      data: { lastProviderId: picked[picked.length - 1].id },
    });

    return tx.lead.update({
      where: { id: leadId },
      data: { status: "ALLOCATED", pendingReason: null },
    });
  }, { maxWait: 20000, timeout: 20000 });
}
