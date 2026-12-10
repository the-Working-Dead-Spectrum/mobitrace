import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  const l = await (p as any).line.findFirst({ where: { code: '19' } });
  console.log(JSON.stringify(l, null, 2));
}
main().finally(() => p.$disconnect());
