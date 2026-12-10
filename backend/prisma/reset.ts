import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  await (p as any).stop.deleteMany();
  await (p as any).route.deleteMany();
  await (p as any).sharingSession.deleteMany();
  await (p as any).vehicle.deleteMany();
  await (p as any).line.deleteMany();
  console.log('base vidée');
}
main().finally(() => p.$disconnect());
