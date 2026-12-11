import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

@Injectable()
export class HealthService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async check() {
    const checks: Record<string, { status: 'up' | 'down'; error?: string }> = {};

    // Database check
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      checks.database = { status: 'up' };
    } catch (err: any) {
      checks.database = { status: 'down', error: err.message };
    }

    // Redis check
    try {
      await this.redis.ping();
      checks.redis = { status: 'up' };
    } catch (err: any) {
      checks.redis = { status: 'down', error: err.message };
    }

    const allUp = Object.values(checks).every((c) => c.status === 'up');

    return {
      status: allUp ? 'up' : 'degraded',
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
