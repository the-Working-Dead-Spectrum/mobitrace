import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { SharingService } from '../sharing/sharing.service';
import { SharingStatus } from '../../common/validators/dto';
import { QueueService } from '../../infrastructure/queues/queue.service';

interface PositionData {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy: number;
  timestamp: string;
}

interface TripContext {
  sessionId: string;
  routeId?: string;
  vehicleId?: string;
  positions: PositionData[];
  lastValidatedPosition?: PositionData;
}

@Injectable()
export class TripMonitoringService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private sharingService: SharingService,
    private queue: QueueService,
  ) {}

  // Configuration thresholds
  private readonly CONFIG = {
    MAX_DISTANCE_FROM_ROUTE: 200, // meters
    MIN_SPEED_MOVING: 5, // km/h
    MAX_SPEED_STOPPED: 3, // km/h
    IMMOBILIZATION_TIMEOUT: 5 * 60 * 1000, // 5 minutes
    TERMINUS_PROXIMITY: 100, // meters
    MIN_POSITIONS_FOR_ANALYSIS: 3,
    SUSPECTED_END_CONFIRMATION_DELAY: 2 * 60 * 1000, // 2 minutes
  };

  // Main entry point for position processing
  async processPosition(data: { sessionId: string; position: PositionData }) {
    const { sessionId, position } = data;

    // Get session and context
    const session = await this.sharingService.getSessionById(sessionId);
    if (session.status !== SharingStatus.ACTIVE) return;

    // Get recent positions for context
    const recentPositions = await this.getRecentPositions(sessionId, 10);
    const context: TripContext = {
      sessionId,
      routeId: session.routeId ?? undefined,
      vehicleId: session.vehicleId ?? undefined,
      positions: [...recentPositions, position],
    };

    // Run detection checks
    await Promise.all([
      this.checkTerminusReached(context, session),
      this.checkSuspectedEnd(context, session),
      this.checkDeviation(context, session),
    ]);

    // Schedule next check if still active
    if (session.status === SharingStatus.ACTIVE) {
      await this.queue.addTripEndCheckJob(sessionId, this.CONFIG.IMMOBILIZATION_TIMEOUT);
    }
  }

  // Check if bus reached terminus
  private async checkTerminusReached(context: TripContext, session: any) {
    if (!context.routeId) return;

    const terminus = await this.prisma.stop.findFirst({
      where: { routeId: context.routeId, isTerminus: true },
    });
    if (!terminus) return;

    // Geometry is Unsupported("geometry(Point, 4326)") in Prisma schema,
    // so it may not be available. Skip terminus check if coordinates missing.
    const coords = (terminus as any).geometry;
    if (!coords || !coords.coordinates || coords.coordinates.length < 2) return;

    const distance = this.haversineDistance(
      context.positions[context.positions.length - 1].latitude,
      context.positions[context.positions.length - 1].longitude,
      Number(coords.coordinates[1]), // GeoJSON [lng, lat]
      Number(coords.coordinates[0]),
    );

    if (distance <= this.CONFIG.TERMINUS_PROXIMITY) {
      await this.sharingService.markTerminusReached(session.id);
    }
  }

  // Check for suspected trip end (immobilization, wrong direction, etc.)
  private async checkSuspectedEnd(context: TripContext, session: any) {
    const positions = context.positions;
    if (positions.length < this.CONFIG.MIN_POSITIONS_FOR_ANALYSIS) return;

    const latest = positions[positions.length - 1];
    const previous = positions[positions.length - 2];

    // Check immobilization
    const timeSinceLastMove = Date.now() - new Date(latest.timestamp).getTime();
    const isImmobile = latest.speed !== undefined && latest.speed < this.CONFIG.MAX_SPEED_STOPPED;

    // Check if moving away from route
    let isDeviating = false;
    if (context.routeId) {
      // Would check distance from route using PostGIS
      // isDeviating = await this.checkDistanceFromRoute(context);
    }

    // Check direction consistency
    const isWrongDirection = this.checkDirectionConsistency(positions);

    // Determine if trip end suspected
    const shouldSuspectEnd = 
      (isImmobile && timeSinceLastMove > this.CONFIG.IMMOBILIZATION_TIMEOUT) ||
      isDeviating ||
      isWrongDirection;

    if (shouldSuspectEnd && session.status === SharingStatus.ACTIVE) {
      await this.sharingService.markSuspectedEnd(session.id);
    }
  }

  // Check for route deviation
  private async checkDeviation(context: TripContext, session: any) {
    if (!context.routeId) return;

    // Check if multiple contributors on same vehicle report similar deviation
    if (context.vehicleId) {
      const otherSessions = await this.prisma.sharingSession.findMany({
        where: {
          vehicleId: context.vehicleId,
          status: SharingStatus.ACTIVE,
          id: { not: session.id },
        },
      });

      if (otherSessions.length > 0) {
        // Compare positions with other contributors
        // If they're all deviating similarly, it might be a real route change
        // For now, just log
        console.log(`Vehicle ${context.vehicleId} has ${otherSessions.length} other active contributors`);
      }
    }
  }

  // Helper: Get recent positions for a session
  private async getRecentPositions(sessionId: string, limit: number): Promise<PositionData[]> {
    const positions = await this.prisma.sharedPosition.findMany({
      where: { sessionId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });

    return positions
      .reverse()
      .map((p) => ({
        latitude: p.latitude,
        longitude: p.longitude,
        speed: p.speed ?? undefined,
        heading: p.heading ?? undefined,
        accuracy: p.accuracy,
        timestamp: p.timestamp.toISOString(),
      }));
  }

  // Helper: Check direction consistency
  private checkDirectionConsistency(positions: PositionData[]): boolean {
    if (positions.length < 3) return false;
    
    // Simple check: are we consistently moving away from the last known route direction?
    // This is a placeholder - real implementation would compare with route geometry
    return false;
  }

  // Helper: Haversine distance
  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // meters
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}