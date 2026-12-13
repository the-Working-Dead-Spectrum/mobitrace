import { Injectable, NotFoundException, BadRequestException, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService, SharingSessionData } from '../../infrastructure/redis/redis.service';
import { QueueService, TripMonitoringJobData } from '../../infrastructure/queues/queue.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateSharingSessionDto, SharePositionDto, StopSharingDto, SharingStatus, DestinationType } from '../../common/validators/dto';
import { VehiclesService } from '../vehicles/vehicles.service';
import { NotificationsService } from '../notifications/notifications.service';
import { randomUUID } from 'crypto';

@Injectable()
export class SharingService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private queue: QueueService,
    @Inject(forwardRef(() => RealtimeGateway)) private realtimeGateway: RealtimeGateway,
    @Inject(forwardRef(() => VehiclesService)) private vehiclesService: VehiclesService,
    @Inject(forwardRef(() => NotificationsService)) private notificationsService: NotificationsService,
  ) {}

  // Start a new sharing session
  async startSession(data: CreateSharingSessionDto, contributorId?: string) {
    // Validate line exists
    const line = await this.prisma.line.findUnique({ where: { id: data.lineId } });
    if (!line) throw new NotFoundException('Line not found');

    // Validate vehicle if provided
    if (data.vehicleId) {
      const vehicle = await this.prisma.vehicle.findUnique({ where: { id: data.vehicleId } });
      if (!vehicle || vehicle.lineId !== data.lineId) {
        throw new BadRequestException('Vehicle does not belong to this line');
      }
    }

    // Validate route if provided
    if (data.routeId) {
      const route = await this.prisma.route.findUnique({ where: { id: data.routeId } });
      if (!route || route.lineId !== data.lineId) {
        throw new BadRequestException('Route does not belong to this line');
      }
    }

    const session = await this.prisma.sharingSession.create({
      data: {
        lineId: data.lineId,
        vehicleId: data.vehicleId,
        routeId: data.routeId,
        direction: data.direction,
        destinationType: data.destinationType,
        alightingStopId: data.alightingStopId,
        alightingStopName: data.alightingStopName,
        contributorId,
        contributorName: data.contributorName,
        status: SharingStatus.PENDING,
      },
      include: {
        line: true,
        vehicle: true,
        route: true,
      },
    });

    // Cache in Redis (optional)
    const sessionData: SharingSessionData = {
      sessionId: session.id,
      sessionToken: session.sessionToken,
      lineId: session.lineId,
      vehicleId: session.vehicleId ?? undefined,
      routeId: session.routeId ?? undefined,
      direction: session.direction ?? undefined,
      destinationType: session.destinationType ?? undefined,
      alightingStopId: session.alightingStopId ?? undefined,
      alightingStopName: session.alightingStopName ?? undefined,
      status: session.status,
      contributorId: session.contributorId ?? undefined,
      contributorName: session.contributorName ?? undefined,
      totalPositions: 0,
    };
    try {
      await this.redis.setSharingSession(session.id, sessionData);
    } catch {
      // Redis unavailable, continue without cache
    }

    return session;
  }

  // Get session by token (public access for PWA)
  async getSessionByToken(token: string) {
    const session = await this.prisma.sharingSession.findUnique({
      where: { sessionToken: token },
      include: {
        line: true,
        vehicle: true,
        route: true,
        positions: { orderBy: { timestamp: 'desc' }, take: 1 },
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  // Get active sessions aggregated by line/direction (one entry per active line)
  async getActiveSessionsByLine() {
    const sessions = await this.prisma.sharingSession.findMany({
      where: {
        status: SharingStatus.ACTIVE,
      },
      orderBy: { lastPositionAt: 'desc' },
      include: {
        line: true,
      },
    });

    // Aggregate by lineId + direction: keep the most recent position per line
    const aggregated = new Map<string, any>();
    for (const session of sessions) {
      const key = `${session.lineId}|${session.direction}`;
      if (!aggregated.has(key)) {
        aggregated.set(key, {
          lineId: session.lineId,
          line: session.line,
          direction: session.direction,
          latitude: session.lastLatitude,
          longitude: session.lastLongitude,
          lastPositionAt: session.lastPositionAt,
          activePassengers: 0,
          // Partage représentatif (position la plus récente) : permet de
          // diriger le clic sur la carte/liste vers /track/:token
          sessionId: session.id,
          sessionToken: session.sessionToken,
        });
      }
      const entry = aggregated.get(key);
      entry.activePassengers += 1;
      // Keep the most recent position
      if (session.lastPositionAt && (!entry.lastPositionAt || session.lastPositionAt > entry.lastPositionAt)) {
        entry.latitude = session.lastLatitude;
        entry.longitude = session.lastLongitude;
        entry.lastPositionAt = session.lastPositionAt;
        entry.sessionId = session.id;
        entry.sessionToken = session.sessionToken;
      }
    }

    return Array.from(aggregated.values()).map((entry) => {
      const now = Date.now();
      const lastPos = entry.lastPositionAt ? new Date(entry.lastPositionAt).getTime() : 0;
      const ageMinutes = lastPos ? (now - lastPos) / 60000 : Infinity;

      // Freshness (CDC §6)
      let freshness: 'recent' | 'old' | 'expired' = 'expired';
      if (ageMinutes < 5) freshness = 'recent';
      else if (ageMinutes < 15) freshness = 'old';

      // Reliability
      let reliability: 'recoupe' | 'simple' = 'simple';
      if (entry.activePassengers >= 2) reliability = 'recoupe';

      return {
        ...entry,
        freshness,
        reliability,
        ageMinutes: Math.round(ageMinutes),
      };
    });
  }

  // Get session by ID (internal)
  async getSessionById(id: string) {
    const session = await this.prisma.sharingSession.findUnique({
      where: { id },
      include: { line: true, vehicle: true, route: true },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  // Contributor gives consent and starts sharing
  async giveConsent(sessionId: string) {
    const session = await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: {
        status: SharingStatus.ACTIVE,
        consentGiven: true,
        consentAt: new Date(),
        startedAt: new Date(),
      },
    });

    // Update cache
    const cached = await this.redis.getSharingSession(sessionId);
    if (cached) {
      cached.status = SharingStatus.ACTIVE;
      cached.consentGiven = true;
      await this.redis.setSharingSession(sessionId, cached);
    }

    // Broadcast new active session to all connected clients
    try {
      const fullSession = await this.prisma.sharingSession.findUnique({
        where: { id: sessionId },
        include: {
          line: true,
          vehicle: true,
          route: true,
        },
      });
      if (fullSession) {
        this.realtimeGateway.broadcastNewSession(fullSession);
      }
    } catch (error) {
      console.error('Failed to broadcast new session:', error);
    }

    return session;
  }

  // Receive GPS position from contributor
  async sharePosition(sessionId: string, data: SharePositionDto) {
    const session = await this.getSessionById(sessionId);
    
    if (session.status !== SharingStatus.ACTIVE) {
      throw new BadRequestException(`Cannot share position: session is ${session.status}`);
    }

    // Accuracy validation: positions with poor GPS accuracy are kept as
    // best-available estimates but flagged as not validated, instead of
    // being rejected (which would freeze lastPositionAt and make the
    // session look expired to everyone else).
    const isValidated = data.accuracy <= 100;

    // Save position
    const position = await this.prisma.sharedPosition.create({
      data: {
        sessionId,
        latitude: data.latitude,
        longitude: data.longitude,
        altitude: data.altitude,
        speed: data.speed,
        heading: data.heading,
        accuracy: data.accuracy,
        isValidated,
        timestamp: new Date(data.timestamp),
      },
    });

    // Update session
    await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: {
        lastLatitude: data.latitude,
        lastLongitude: data.longitude,
        lastAccuracy: data.accuracy,
        lastPositionAt: new Date(data.timestamp),
        totalPositions: { increment: 1 },
      },
    });

    // Update Redis cache
    try {
      const cached = await this.redis.getSharingSession(sessionId);
      if (cached) {
        cached.lastLatitude = data.latitude;
        cached.lastLongitude = data.longitude;
        cached.lastAccuracy = data.accuracy;
        cached.lastPositionAt = data.timestamp;
        cached.totalPositions += 1;
        await this.redis.setSharingSession(sessionId, cached);
      }
    } catch {
      // Redis unavailable, continue without cache
    }

    // Update vehicle position cache so line-tracking can see shared buses
    if (session.vehicleId) {
      try {
        await this.vehiclesService.updatePosition(session.vehicleId, {
          vehicleId: session.vehicleId,
          latitude: data.latitude,
          longitude: data.longitude,
          altitude: data.altitude,
          speed: data.speed,
          heading: data.heading,
          accuracy: data.accuracy,
          timestamp: data.timestamp,
        });
        await this.notificationsService.broadcastPosition(session.lineId, {
          vehicleId: session.vehicleId,
          lineId: session.lineId,
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          accuracy: data.accuracy,
          timestamp: data.timestamp,
        });
      } catch {
        // Non-fatal: position already saved to shared_positions
      }
    }

    // Queue for trip monitoring
    try {
      await this.queue.addTripMonitoringJob({
        sessionId,
        position: {
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          accuracy: data.accuracy,
          timestamp: data.timestamp,
        },
      });
    } catch {
      // Queue unavailable, continue without job
    }

    // Queue for position broadcasting
    try {
      await this.queue.addPositionJob({
        sessionId,
        vehicleId: session.vehicleId ?? undefined,
        lineId: session.lineId,
        latitude: data.latitude,
        longitude: data.longitude,
        speed: data.speed,
        heading: data.heading,
        accuracy: data.accuracy,
        timestamp: data.timestamp,
      });
    } catch {
      // Queue unavailable, continue without job
    }

    return position;
  }

  // Stop sharing session
  async stopSession(sessionId: string, data: StopSharingDto) {
    const session = await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: {
        status: SharingStatus.STOPPED,
        endedAt: new Date(),
        alightingStopId: data.alightingStopId,
        alightingStopName: data.alightingStopName,
        alightingAt: new Date(),
      },
    });

    // Remove from Redis
    try {
      await this.redis.deleteSharingSession(sessionId);
    } catch {
      // Redis unavailable
    }

    // Queue notification
    try {
      await this.queue.addNotificationJob({
        type: 'session_stopped',
        sessionId,
        sessionToken: session.sessionToken,
        data: { reason: data.reason },
      });
    } catch {
      // Queue unavailable
    }

    // Broadcast session stopped to all connected clients
    try {
      const fullSession = await this.prisma.sharingSession.findUnique({
        where: { id: sessionId },
        include: { line: true, vehicle: true, route: true },
      });
      if (fullSession) {
        this.realtimeGateway.broadcastSessionStopped(sessionId, fullSession);
      }
    } catch (error) {
      console.error('Failed to broadcast stopped session:', error);
    }

    // Fin de trajet : supprimer définitivement la session
    // (les positions partagées et événements sont supprimés en cascade)
    try {
      await this.prisma.sharingSession.delete({
        where: { id: sessionId },
      });
    } catch (error) {
      console.error('Failed to delete stopped session:', error);
    }

    return session;
  }

  // Update session status (called by trip monitoring)
  async updateStatus(sessionId: string, status: SharingStatus) {
    const session = await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: { status },
    });

    try {
      const cached = await this.redis.getSharingSession(sessionId);
      if (cached) {
        cached.status = status;
        await this.redis.setSharingSession(sessionId, cached);
      }
    } catch {
      // Redis unavailable
    }

    return session;
  }

  // Mark terminus reached
  async markTerminusReached(sessionId: string) {
    const session = await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: {
        status: SharingStatus.TERMINUS_REACHED,
        terminusReachedAt: new Date(),
        endedAt: new Date(),
      },
    });

    try {
      await this.redis.deleteSharingSession(sessionId);
    } catch {
      // Redis unavailable
    }

    try {
      await this.queue.addNotificationJob({
        type: 'terminus_reached',
        sessionId,
        sessionToken: session.sessionToken,
      });
    } catch {
      // Queue unavailable
    }

    return session;
  }

  // Mark suspected end
  async markSuspectedEnd(sessionId: string) {
    const session = await this.prisma.sharingSession.update({
      where: { id: sessionId },
      data: {
        status: SharingStatus.SUSPECTED_END,
        suspectedEndAt: new Date(),
      },
    });

    try {
      const cached = await this.redis.getSharingSession(sessionId);
      if (cached) {
        cached.status = SharingStatus.SUSPECTED_END;
        await this.redis.setSharingSession(sessionId, cached);
      }
    } catch {
      // Redis unavailable
    }

    try {
      await this.queue.addNotificationJob({
        type: 'trip_end_suspected',
        sessionId,
        sessionToken: session.sessionToken,
      });
    } catch {
      // Queue unavailable
    }

    return session;
  }

  // Stop AND delete all existing sharing sessions (admin cleanup):
  // notifie l'arrêt, purge Redis, puis supprime définitivement toutes les
  // sessions (les positions partagées et événements sont supprimés en cascade).
  async stopAllActiveSessions() {
    const sessions = await this.prisma.sharingSession.findMany({
      include: { line: true, vehicle: true, route: true },
    });

    for (const session of sessions) {
      try {
        await this.redis.deleteSharingSession(session.id);
      } catch {
        // Redis unavailable
      }

      try {
        await this.queue.addNotificationJob({
          type: 'session_stopped',
          sessionId: session.id,
          sessionToken: session.sessionToken,
          data: { reason: 'All sessions stopped and deleted by admin' },
        });
      } catch {
        // Queue unavailable
      }

      try {
        this.realtimeGateway.broadcastSessionStopped(session.id, session);
      } catch (error) {
        console.error('Failed to broadcast stopped session:', error);
      }
    }

    const result = await this.prisma.sharingSession.deleteMany({});

    return { count: result.count };
  }

  // Get active sessions for a line
  async getActiveSessions(lineId: string) {
    return this.prisma.sharingSession.findMany({
      where: {
        lineId,
        status: { in: [SharingStatus.ACTIVE, SharingStatus.SUSPECTED_END] },
      },
      include: {
        vehicle: true,
        route: true,
        positions: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  // Get session stats
  async getSessionStats(sessionId: string) {
    const session = await this.getSessionById(sessionId);
    const positions = await this.prisma.sharedPosition.findMany({
      where: { sessionId },
      orderBy: { timestamp: 'asc' },
    });

    const totalDistance = this.calculateDistance(positions);
    const duration = session.endedAt 
      ? session.endedAt.getTime() - (session.startedAt?.getTime() ?? 0) 
      : Date.now() - (session.startedAt?.getTime() ?? 0);

    return {
      session,
      totalPositions: positions.length,
      totalDistanceKm: totalDistance,
      durationMinutes: Math.floor(duration / 60000),
      averageSpeed: duration > 0 ? (totalDistance / (duration / 3600000)) : 0,
    };
  }

  async getAllActiveSessions() {
    return this.prisma.sharingSession.findMany({
      where: {
        status: { in: [SharingStatus.ACTIVE, SharingStatus.SUSPECTED_END] },
      },
      include: {
        vehicle: true,
        route: true,
        line: true,
        positions: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  private calculateDistance(positions: { latitude: number; longitude: number }[]): number {
    if (positions.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < positions.length; i++) {
      total += this.haversineDistance(
        positions[i - 1].latitude,
        positions[i - 1].longitude,
        positions[i].latitude,
        positions[i].longitude,
      );
    }
    return total;
  }

  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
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