import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const providerId = Number(body?.providerId);
  if (!Number.isInteger(providerId) || providerId < 1 || providerId > 8) {
    return Response.json({ error: "Invalid provider" }, { status: 400 });
  }
  const payment = await prisma.payment.create({ data: { providerId } });
  return Response.json({ paymentId: payment.id, status: payment.status }, { status: 201 });
}
