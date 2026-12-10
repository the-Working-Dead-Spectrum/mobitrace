import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

const SOTRA_MODES = new Set(['bus', 'express', 'wibus', 'bateau']);

function decodePolyline(str: string): [number, number][] {
  const coords: [number, number][] = [];
  let index = 0, lat = 0, lng = 0;
  while (index < str.length) {
    let b, shift = 0, result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
    lat += dlat;
    shift = 0; result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
    lng += dlng;
    coords.push([lng / 1e5, lat / 1e5]);
  }
  return coords;
}

async function main() {
  await (prisma as any).stop.deleteMany();
  await (prisma as any).route.deleteMany();
  await (prisma as any).sharingSession.deleteMany();
  await (prisma as any).vehicle.deleteMany();
  await (prisma as any).line.deleteMany();
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'datas', 'reseau.json'), 'utf8'));
  const lieuxRaw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'datas', 'lieux.json'), 'utf8'));
  const sn: string[] = raw.sn;
  const lieux: { name: string; cat: string; lat: number; lng: number }[] = lieuxRaw.map((l: any) => ({ name: l[0], cat: l[1], lat: l[2], lng: l[3] }));
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const lieuIndex = new Map(lieux.map((l) => [norm(l.name), l]));
  function findLieu(name: string) {
    const n = norm(name);
    if (lieuIndex.has(n)) return lieuIndex.get(n)!;
    const tokens = n.split(/(?=[A-Z])|(?<=\D)(?=\d)/).filter(Boolean);
    // require all tokens of stop name present in a lieu name
    for (const l of lieux) {
      const ln = norm(l.name);
      if (tokens.length > 0 && tokens.every((t) => ln.includes(t))) return l;
    }
    return null;
  }
  const routes = raw.routes as Record<string, any>;
  const pats = raw.pats as Record<string, any>;

  // group parcours by route index
  const patsByRoute: Record<string, any[]> = {};
  for (const pk in pats) {
    const p = pats[pk];
    const r = String(p.r);
    (patsByRoute[r] ||= []).push({ ...p, _key: pk });
  }

  for (const rk in routes) {
    const r = routes[rk];
    if (!SOTRA_MODES.has(r.m)) continue;
    const line = await prisma.line.create({
      data: { code: `sotra-${rk}`, name: r.n, description: r.a, color: '#FF6B35' },
    });

    const ps = patsByRoute[rk] || [];
    const directions = ['aller', 'retour'];
    for (let i = 0; i < Math.min(ps.length, 2); i++) {
      const p = ps[i];
      const coords = p.g ? decodePolyline(p.g) : [];
      const geometryWkt = coords.length
        ? `LINESTRING(${coords.map(([lng, lat]) => `${lng} ${lat}`).join(',')})`
        : null;
      const route = await (prisma as any).route.create({
        data: {
          lineId: line.id,
          direction: directions[i],
          distance: 0,
          duration: 0,
        },
      });
      // geometry stored separately not possible via client; skip to avoid connection timeouts
      const stops: number[] = p.s || [];
      await (prisma as any).stop.createMany({
        data: stops.map((idx: number, seq: number) => ({
          routeId: route.id,
          name: sn[idx] || `Arrêt ${idx}`,
          code: String(idx),
          sequence: seq,
          isTerminus: seq === 0 || seq === stops.length - 1,
        })),
      });
      // fix stop geometry from sn? sn has no coords; leave 0,0 placeholder
    }
  }
  console.log('Seed SOTRA terminé');
}

main().finally(() => prisma.$disconnect());
