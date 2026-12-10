import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnModuleDestroy {
  constructor(private configService: ConfigService) {
    const isUpstash = configService.get('REDIS_HOST', '').includes('upstash.io');
    super({
      host: configService.get('REDIS_HOST', 'localhost'),
      port: configService.get('REDIS_PORT', 6379),
      password: configService.get('REDIS_PASSWORD') || undefined,
      db: configService.get('REDIS_DB', 0),
      tls: isUpstash ? {} : undefined,
      retryStrategy: (times) => Math.min(times * 50, 2000),
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
    });
  }

  async onModuleInit() {
    try {
      await this.connect();
      console.log('🔴 Redis connected');
    } catch {
      console.log('🔴 Redis unavailable (continuing without cache)');
    }
  }

  async onModuleDestroy() {
    await this.quit();
  }

  // Helper methods for MobiTrace
  async setVehiclePosition(vehicleId: string, position: VehiclePositionData, ttl = 300) {
    const key = `vehicle:position:${vehicleId}`;
    await this.setex(key, ttl, JSON.stringify(position));
  }

  async getVehiclePosition(vehicleId: string): Promise<VehiclePositionData | null> {
    const key = `vehicle:position:${vehicleId}`;
    const data = await this.get(key);
    return data ? JSON.parse(data) : null;
  }

  async setSharingSession(sessionId: string, session: SharingSessionData, ttl = 3600) {
    const key = `sharing:session:${sessionId}`;
    await this.setex(key, ttl, JSON.stringify(session));
  }

  async getSharingSession(sessionId: string): Promise<SharingSessionData | null> {
    const key = `sharing:session:${sessionId}`;
    const data = await this.get(key);
    return data ? JSON.parse(data) : null;
  }

  async deleteSharingSession(sessionId: string) {
    const key = `sharing:session:${sessionId}`;
    await this.del(key);
  }

  async setActiveContributor(contributorId: string, data: ContributorData, ttl = 1800) {
    const key = `contributor:active:${contributorId}`;
    await this.setex(key, ttl, JSON.stringify(data));
  }

  async getActiveContributor(contributorId: string): Promise<ContributorData | null> {
    const key = `contributor:active:${contributorId}`;
    const data = await this.get(key);
    return data ? JSON.parse(data) : null;
  }

  // Pub/Sub for real-time events
  async pubPublish(channel: string, message: unknown) {
    return (this as any).publish(channel, JSON.stringify(message));
  }

  async pubSubscribe(channel: string, callback: (message: unknown) => void) {
    const subscriber = this.duplicate();
    await (subscriber as any).subscribe(channel);
    subscriber.on('message', (ch, msg) => {
      if (ch === channel) {
        try {
          callback(JSON.parse(msg));
        } catch {
          callback(msg);
        }
      }
    });
    return subscriber;
  }
}

export interface VehiclePositionData {
  vehicleId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp: string;
}

export interface SharingSessionData {
  sessionId: string;
  sessionToken: string;
  lineId: string;
  vehicleId?: string;
  routeId?: string;
  direction?: string;
  destinationType?: string;
  alightingStopId?: string;
  alightingStopName?: string;
  status: string;
  consentGiven?: boolean;
  contributorId?: string;
  contributorName?: string;
  lastLatitude?: number;
  lastLongitude?: number;
  lastAccuracy?: number;
  lastPositionAt?: string;
  totalPositions: number;
}

export interface ContributorData {
  contributorId: string;
  sessionId: string;
  lastActivityAt: string;
  positionCount: number;
}