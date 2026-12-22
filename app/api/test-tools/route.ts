import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { allocateLead } from "@/lib/allocate";
import { deliver } from "@/lib/notify";
import { sign } from "@/lib/signature";
import { POST as webhook } from "@/app/api/webhook/payment-success/route";

async function callWebhook(payload: object, badSignature = false) {
  const body = JSON.stringify(payload);
  const res = await webhook(new Request("http://internal/webhook", {
    method: "POST", body,
    headers: { "x-signature": badSignature ? "wrong" : sign(body) },
  }));
  return { httpStatus: res.status, ...(await res.json()) };
}

export async function POST(request: Request) {
  const key = process.env.ADMIN_KEY;
  if (!key || request.headers.get("x-admin-key") !== key) {
    return Response.json({ error: "Wrong password" }, { status: 401 });
  }
  const { action, providerId } = await request.json();

  if (["success", "failed", "duplicate", "invalid"].includes(action)) {
    const payment = await prisma.payment.create({ data: { providerId: Number(providerId) } });
    const payload = { eventId: randomUUID(), paymentId: payment.id, status: action === "failed" ? "failed" : "success" };
    const results = [await callWebhook(payload, action === "invalid")];
    if (action === "duplicate") results.push(await callWebhook(payload));
    return Response.json({ results });
  }

  if (action === "failNotification") {
    const lead = await prisma.lead.findFirst({
      where: { status: "ALLOCATED" }, orderBy: { createdAt: "desc" },
    });
    if (!lead) return Response.json({ error: "No allocated lead yet" });
    await prisma.notification.updateMany({
      where: { assignment: { leadId: lead.id } }, data: { status: "PENDING" },
    });
    return Response.json({ failed: await deliver(lead.id, true) });
  }

  if (action === "retry") {
    const pending = await prisma.lead.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" } });
    let allocated = 0;
    for (const lead of pending) {
      if ((await allocateLead(lead.id)).status === "ALLOCATED") allocated++;
    }
    return Response.json({ pendingLeads: pending.length, allocated, notificationsSent: await deliver() });
  }

  const month = new Date().toISOString().slice(0, 7);
  const providers = await prisma.provider.findMany({ orderBy: { id: "asc" } });
  return Response.json({
    quotas: providers.map((p) => `${p.name}: used ${p.cycle === month ? p.used : 0}/${p.monthlyQuota}${p.subscriptionActive ? " (subscribed)" : ""}`),
    pending: await prisma.lead.findMany({ where: { status: "PENDING" }, select: { name: true, serviceId: true, pendingReason: true } }),
    failedNotifications: await prisma.notification.count({ where: { status: "FAILED" } }),
    recentEvents: await prisma.webhookEvent.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { type: true, status: true, createdAt: true } }),
  });
}
