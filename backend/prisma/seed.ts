import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

function readGeojson(name: string) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '../docs', name), 'utf-8'));
}

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data (dev only)
  if (process.env.NODE_ENV !== 'production') {
    await prisma.sharedPosition.deleteMany();
    await prisma.tripEvent.deleteMany();
    await prisma.sharingSession.deleteMany();
    await prisma.vehiclePosition.deleteMany();
    await prisma.vehicle.deleteMany();
    await prisma.$executeRaw`DELETE FROM stops`;
    await prisma.$executeRaw`DELETE FROM routes`;
    await prisma.line.deleteMany();
    await prisma.contributor.deleteMany();
    await prisma.systemConfig.deleteMany();
    console.log('🧹 Cleaned existing data');
  }

  // 1. Import des lignes SOTRA depuis abidjantransport-lignes.geojson
  const lignesData = readGeojson('abidjantransport-lignes.geojson');
  const lineFeatures = lignesData.features as Array<{ geometry: any; properties: any }>;

  let lineCount = 0;
  for (const feature of lineFeatures) {
    const geom = feature.geometry;
    const props = feature.properties || {};
    const lineCode = (props.code || props.name || `L${String(lineCount + 1).padStart(3, '0')}`).toString();
    const lineName = (props.name || props.nom || `Ligne SOTRA ${lineCode}`).toString();
    const color = (props.color || '#123C43').toString();

    const line = await prisma.line.create({
      data: { code: lineCode, name: lineName, description: null, color, isActive: true },
    });

    // Créer une route aller avec la géométrie PostGIS
    if (geom && (geom.type === 'LineString' || geom.type === 'MultiLineString')) {
      // Si MultiLineString, prendre le premier LineString pour correspondre au type de colonne
      const lineStringGeom = geom.type === 'MultiLineString'
        ? { type: 'LineString', coordinates: geom.coordinates[0] as any }
        : geom;
      const routeId = `route_${line.id}_aller`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO routes (id, "lineId", direction, geometry, distance, duration, "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, 'aller', ST_GeomFromGeoJSON($3), 0, 30, true, NOW(), NOW())`,
        routeId,
        line.id,
        JSON.stringify(lineStringGeom),
      );

      // Route retour (même géométrie pour le seed)
      const routeIdRetour = `route_${line.id}_retour`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO routes (id, "lineId", direction, geometry, distance, duration, "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, 'retour', ST_GeomFromGeoJSON($3), 0, 30, true, NOW(), NOW())`,
        routeIdRetour,
        line.id,
        JSON.stringify(lineStringGeom),
      );
    }

    // Créer quelques véhicules par ligne
    for (let i = 1; i <= 2; i++) {
      await prisma.vehicle.create({
        data: {
          plateNumber: `AB-${lineCode}-${String(i).padStart(3, '0')}`,
          lineId: line.id,
          type: 'BUS',
          capacity: 70,
          isActive: true,
        },
      });
    }

    lineCount++;
  }
  console.log(`✅ ${lineCount} lignes SOTRA importées`);

  // 2. Import des arrêts/gares depuis gares-routieres-et-arrets-bus-et-bateaux-sotra.geojson
  const arretsData = readGeojson('gares-routieres-et-arrets-bus-et-bateaux-sotra.geojson');
  const arretFeatures = arretsData.features as Array<{ geometry: any; properties: any }>;

  // Récupérer la première ligne et sa route pour associer les arrêts
  const firstLine = await prisma.line.findFirst();
  if (!firstLine) {
    console.error('❌ Aucune ligne créée, impossible d\'associer les arrêts');
    return;
  }
  const firstRoute = await prisma.route.findFirst({ where: { lineId: firstLine.id } });
  if (!firstRoute) {
    console.error('❌ Aucune route trouvée');
    return;
  }

  let stopCount = 0;
  for (const feature of arretFeatures) {
    const props = feature.properties || {};
    const lieu = (props.Lieu || props.nom || `Arrêt ${stopCount + 1}`).toString();

    // Extraire lat/lon depuis _geopoint ("lat,lon") ou centroïde du polygon
    let lat: number | null = null;
    let lon: number | null = null;

    const geopoint = props._geopoint || props.geopoint;
    if (typeof geopoint === 'string') {
      const parts = geopoint.split(',').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        lat = parts[0];
        lon = parts[1];
      }
    }

    if ((lat === null || lon === null) && feature.geometry) {
      const coords = feature.geometry.coordinates;
      if (feature.geometry.type === 'Polygon' && coords[0]) {
        const ring = coords[0];
        lat = ring.reduce((sum: number, c: number[]) => sum + c[1], 0) / ring.length;
        lon = ring.reduce((sum: number, c: number[]) => sum + c[0], 0) / ring.length;
      } else if (feature.geometry.type === 'Point' && coords.length === 2) {
        lon = coords[0];
        lat = coords[1];
      }
    }

    if (lat === null || lon === null) continue;

    const stopId = `stop_${stopCount}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO stops (id, "routeId", name, code, sequence, geometry, "isTerminus", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, ST_GeomFromGeoJSON($6), $7, NOW(), NOW())`,
      stopId,
      firstRoute.id,
      lieu,
      `STP${String(stopCount + 1).padStart(3, '0')}`,
      stopCount + 1,
      JSON.stringify({ type: 'Point', coordinates: [lon, lat] }),
      stopCount === 0,
    );
    stopCount++;
  }
  console.log(`✅ ${stopCount} arrêts importés`);

  // 3. Configuration système
  await prisma.systemConfig.createMany({
    data: [
      { key: 'gps_accuracy_threshold', value: 100, description: 'Max GPS accuracy in meters' },
      { key: 'position_ttl', value: 300, description: 'Position cache TTL in seconds' },
      { key: 'trip_immobilization_timeout', value: 300000, description: 'Trip end detection timeout (ms)' },
      { key: 'terminus_proximity', value: 100, description: 'Terminus detection radius (meters)' },
      { key: 'max_distance_from_route', value: 200, description: 'Max deviation from route (meters)' },
    ],
  });

  console.log('✅ Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });