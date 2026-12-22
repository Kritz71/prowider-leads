import { prisma } from "@/lib/db";

// Only updates notification records, so a retry never duplicates an assignment
export async function deliver(leadId?: string, fail = false) {
  const due = await prisma.notification.findMany({
    where: { status: { in: ["PENDING", "FAILED"] }, ...(leadId ? { assignment: { leadId } } : {}) },
  });
  for (const n of due) {
    await prisma.notification.update({
      where: { id: n.id },
      data: {
        status: fail ? "FAILED" : "SENT",
        lastError: fail ? "Simulated email failure" : null,
        attempts: { increment: 1 },
      },
    });
  }
  return due.length;
}
