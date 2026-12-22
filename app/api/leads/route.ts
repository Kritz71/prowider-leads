import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { allocateLead } from "@/lib/allocate"; import { deliver } from "@/lib/notify";

const schema = z.object({
  name: z.string().trim().min(2),
  mobile: z.string().trim().regex(/^\d{10}$/),
  city: z.string().trim().min(2),
  serviceId: z.coerce.number().int().min(1).max(3),
  description: z.string().trim().min(5),
});

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: "Please check the form fields" }, { status: 400 });
  }

  let leadId: string;
  try {
    leadId = (await prisma.lead.create({ data: input.data })).id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "Enquiry already submitted for this service" }, { status: 409 });
    }
    console.error(error);
    return Response.json({ error: "Could not save the enquiry" }, { status: 500 });
  }

  try {
    const lead = await allocateLead(leadId); await deliver(leadId).catch(console.error);
    return Response.json({ leadId, status: lead.status, reason: lead.pendingReason }, { status: 201 });
  } catch (error) {
    console.error(error); // the lead is saved and can be retried
    return Response.json({ leadId, status: "PENDING" }, { status: 202 });
  }
}

