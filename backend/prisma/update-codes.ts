import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ' ');
}

async function main() {
  const geo = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'docs', 'abidjantransport-lignes.geojson'), 'utf8'));
  const feats = geo.features as any[];
  const used = new Set<string>((await (prisma as any).line.findMany()).map((l: any) => l.code));
  const lines = await (prisma as any).line.findMany();
  for (const line of lines) {
    const ln = norm(line.name);
    let best: any = null; let score = 0;
    for (const f of feats) {
      const fn = norm(f.properties.name || '');
      const a = new Set(ln.split(/\s+/).filter(Boolean));
      const b = new Set(fn.split(/\s+/).filter(Boolean));
      let inter = 0;
      for (const t of a) if (b.has(t)) inter++;
      const s = inter / Math.max(a.size, b.size);
      if (s > score) { score = s; best = f; }
    }
    if (best && score > 0.4) {
      let code = String(best.properties.code);
      if (used.has(code)) code = `${code}-${line.id.slice(-4)}`;
      used.add(code);
      await (prisma as any).line.update({ where: { id: line.id }, data: { code, name: best.properties.name } });
    }
  }
  console.log('codes mis à jour');
}

main().finally(() => prisma.$disconnect());
