import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

const PAGE_SIZE = 5;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim() ?? "";
  const service = Number(params.get("service")) || 0;
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const month = new Date().toISOString().slice(0, 7);

  const lead: Prisma.LeadWhereInput = {
    ...(service ? { serviceId: service } : {}),
    ...(q ? { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { mobile: { contains: q } },
    ] } : {}),
  };

  const rows = await prisma.provider.findMany({
    orderBy: { id: "asc" },
    include: { services: true, _count: { select: { assignments: true } } },
  });

  const providers = await Promise.all(rows.map(async (p) => ({
    id: p.id,
    name: p.name,
    services: p.services.map((s) => s.serviceId).sort(),
    quota: p.monthlyQuota,
    remaining: p.monthlyQuota - (p.cycle === month ? p.used : 0),
    total: p._count.assignments,
    matches: await prisma.assignment.count({ where: { providerId: p.id, lead } }),
    leads: (await prisma.assignment.findMany({
      where: { providerId: p.id, lead },
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    })).map((a) => a.lead),
  })));

  const pending = await prisma.lead.findMany({
    where: { status: "PENDING" }, orderBy: { createdAt: "desc" },
  });
  const pages = Math.max(1, ...providers.map((p) => Math.ceil(p.matches / PAGE_SIZE)));

  return Response.json({ providers, pending, pages });
}
