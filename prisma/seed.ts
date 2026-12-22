import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const mandatory: Record<number, number[]> = { 1: [1], 2: [5], 3: [1, 4] };

async function main() {
  const cycle = new Date().toISOString().slice(0, 7);

  for (const id of [1, 2, 3]) {
    await prisma.service.upsert({
      where: { id }, update: {}, create: { id, name: `Service ${id}` },
    });
  }

  for (let id = 1; id <= 8; id++) {
    await prisma.provider.upsert({
      where: { id }, update: {}, create: { id, name: `Provider ${id}`, cycle },
    });
    for (const serviceId of [id <= 4 ? 1 : 2, 3]) {
      const isMandatory = mandatory[serviceId].includes(id);
      await prisma.providerService.upsert({
        where: { providerId_serviceId: { providerId: id, serviceId } },
        update: { isMandatory },
        create: { providerId: id, serviceId, isMandatory },
      });
    }
  }
  console.log("Seeded 3 services and 8 providers");
}

main().finally(() => prisma.$disconnect());
