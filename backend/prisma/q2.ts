import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  const line = await (p as any).line.findFirst({ where: { code: '19' }, include: { routes: { include: { stops: { orderBy: { sequence: 'asc' } } } } } });
  for (const r of line.routes) {
    console.log('Direction:', r.direction);
    for (const s of r.stops) console.log(`${s.sequence}. ${s.name}`);
  }
}
main().finally(() => p.$disconnect());
