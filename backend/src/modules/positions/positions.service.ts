import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService, VehiclePositionData } from '../../infrastructure/redis/redis.service';

@Injectable()
export class PositionsService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  // Get latest position for a vehicle (from Redis cache)
  async getVehiclePosition(vehicleId: string): Promise<VehiclePositionData | null> {
    return this.redis.getVehiclePosition(vehicleId);
  }

  // Get latest positions for all vehicles on a line
  async getLinePositions(lineId: string) {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { lineId, isActive: true },
      select: { id: true, plateNumber: true },
    });

    const positions = await Promise.all(
      vehicles.map(async (vehicle) => {
        const position = await this.redis.getVehiclePosition(vehicle.id);
        return { vehicleId: vehicle.id, plateNumber: vehicle.plateNumber, position };
      }),
    );

    return positions.filter((p) => p.position !== null);
  }

  // Get position for a sharing session
  async getSessionPosition(sessionId: string) {
    const session = await this.prisma.sharingSession.findUnique({
      where: { id: sessionId },
      select: { lastLatitude: true, lastLongitude: true, lastAccuracy: true, lastPositionAt: true, status: true },
    });
    return session;
  }

  // Get positions for multiple sessions (for map display)
  async getSessionsPositions(sessionIds: string[]) {
    return this.prisma.sharingSession.findMany({
      where: { id: { in: sessionIds } },
      select: {
        id: true,
        sessionToken: true,
        lastLatitude: true,
        lastLongitude: true,
        lastAccuracy: true,
        lastPositionAt: true,
        status: true,
        vehicle: { select: { plateNumber: true } },
        route: { select: { direction: true } },
      },
    });
  }

  // Validate position against line route (using PostGIS)
  async validatePosition(lineId: string, latitude: number, longitude: number, maxDistance = 100): Promise<boolean> {
    // This would use PostGIS to check if point is near the line geometry
    // For now, return true - implement with raw query when PostGIS is set up
    return true;
  }

  // Get historical positions for analytics
  async getPositionHistory(
    lineId: string,
    startDate: Date,
    endDate: Date,
    limit = 1000,
  ) {
    return this.prisma.vehiclePosition.findMany({
      where: {
        vehicle: { lineId },
        timestamp: { gte: startDate, lte: endDate },
      },
      orderBy: { timestamp: 'desc' },
      take: limit,
      include: { vehicle: { select: { plateNumber: true } } },
    });
  }
}