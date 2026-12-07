import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

  // Create SOTRA lines for Abidjan
  const lines = [
    { code: '1', name: 'Yopougon - Plateau', description: 'Ligne principale Yopougon vers Plateau', color: '#FF6B35' },
    { code: '5', name: 'Abobo - Plateau', description: 'Ligne Abobo vers Plateau', color: '#004E89' },
    { code: '15', name: 'Cocody - Plateau', description: 'Ligne Cocody vers Plateau', color: '#2E8B57' },
    { code: '23', name: 'Treichville - Plateau', description: 'Ligne Treichville vers Plateau', color: '#DC143C' },
    { code: '34', name: 'Marcory - Plateau', description: 'Ligne Marcory vers Plateau', color: '#9370DB' },
    { code: '45', name: 'Koumassi - Plateau', description: 'Ligne Koumassi vers Plateau', color: '#FF8C00' },
    { code: '50', name: 'Port-Bouët - Plateau', description: 'Ligne Port-Bouët vers Plateau', color: '#20B2AA' },
    { code: '60', name: 'Yopougon - Abobo', description: 'Ligne transversale Yopougon Abobo', color: '#8B4513' },
  ];

  const sampleRoute = {
    type: 'LineString',
    coordinates: [
      [-4.0123, 5.3600], [-4.0100, 5.3580], [-4.0080, 5.3560],
      [-4.0050, 5.3540], [-4.0020, 5.3520], [-4.0000, 5.3500],
      [-3.9980, 5.3480], [-3.9950, 5.3460],
    ],
  };

  for (const lineData of lines) {
    const line = await prisma.line.create({ data: lineData });
    console.log(`✅ Created line: ${line.code} - ${line.name}`);

    for (const direction of ['aller', 'retour'] as const) {
      // Use raw SQL to create route with geometry
      const routeId = `route_${line.id}_${direction}`;
      await prisma.$executeRaw`
        INSERT INTO routes (id, "lineId", direction, geometry, distance, duration, "isActive", "createdAt", "updatedAt")
        VALUES (
          ${routeId},
          ${line.id},
          ${direction},
          ST_GeomFromGeoJSON(${JSON.stringify(sampleRoute)}),
          15000,
          45,
          true,
          NOW(),
          NOW()
        )
      `;

      // Create stops
      const stops = [
        { name: `${line.name} - Terminus ${direction === 'aller' ? 'Départ' : 'Arrivée'}`, code: `${line.code}001`, sequence: 1, isTerminus: true, coordinates: [-4.0123, 5.3600] },
        { name: 'Arrêt 2', code: `${line.code}002`, sequence: 2, isTerminus: false, coordinates: [-4.0100, 5.3580] },
        { name: 'Arrêt 3', code: `${line.code}003`, sequence: 3, isTerminus: false, coordinates: [-4.0080, 5.3560] },
        { name: 'Arrêt 4', code: `${line.code}004`, sequence: 4, isTerminus: false, coordinates: [-4.0050, 5.3540] },
        { name: `${line.name} - Terminus ${direction === 'aller' ? 'Arrivée' : 'Départ'}`, code: `${line.code}005`, sequence: 5, isTerminus: true, coordinates: [-3.9950, 5.3460] },
      ];

      for (const stopData of stops) {
        const stopId = `stop_${line.id}_${direction}_${stopData.sequence}`;
        await prisma.$executeRaw`
          INSERT INTO stops (id, "routeId", name, code, sequence, geometry, "isTerminus", "createdAt", "updatedAt")
          VALUES (
            ${stopId},
            ${routeId},
            ${stopData.name},
            ${stopData.code},
            ${stopData.sequence},
            ST_GeomFromGeoJSON(${JSON.stringify({ type: 'Point', coordinates: stopData.coordinates })}),
            ${stopData.isTerminus},
            NOW(),
            NOW()
          )
        `;
      }
    }

    // Create sample vehicles
    for (let i = 1; i <= 3; i++) {
      await prisma.vehicle.create({
        data: {
          plateNumber: `AB-${line.code}${String(i).padStart(3, '0')}-CD`,
          lineId: line.id,
          type: 'BUS',
          capacity: 70,
        },
      });
    }
  }

  // System configuration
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