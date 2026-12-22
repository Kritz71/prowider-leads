import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isValid } from "@/lib/signature";

export async function POST(request: Request) {
  const raw = await request.text();
  if (!isValid(raw, request.headers.get("x-signature") ?? "")) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  const { eventId, paymentId, status } = JSON.parse(raw);
  if (!eventId || !["success", "failed"].includes(status)) {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  const payment = await prisma.payment.findUnique({ where: { id: String(paymentId) } });
  if (!payment) return Response.json({ error: "Unknown payment" }, { status: 404 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      // The unique eventId rejects a repeat of the same event
      await tx.webhookEvent.create({ data: { eventId, paymentId: payment.id, type: status } });

      // Only a PENDING payment can change, so quota resets once per payment
      const changed = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: status === "success" ? "SUCCESS" : "FAILED" },
      });
      if (changed.count === 1 && status === "success") {
        await tx.provider.update({
          where: { id: payment.providerId },
          data: { used: 0, cycle: new Date().toISOString().slice(0, 7), subscriptionActive: true },
        });
      }
      const outcome = changed.count === 1 ? "PROCESSED" : "IGNORED";
      await tx.webhookEvent.update({ where: { eventId }, data: { status: outcome } });
      return outcome;
    }, { maxWait: 20000, timeout: 20000 });
    return Response.json({ result });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ result: "DUPLICATE" });
    }
    console.error(error);
    return Response.json({ error: "Processing failed" }, { status: 500 });
  }
}
