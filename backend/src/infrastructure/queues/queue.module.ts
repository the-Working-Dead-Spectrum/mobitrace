import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isUpstash = configService.get('REDIS_HOST', '').includes('upstash.io');
        return {
          connection: {
            host: configService.get('REDIS_HOST', 'localhost'),
            port: configService.get('REDIS_PORT', 6379),
            password: configService.get('REDIS_PASSWORD') || undefined,
            db: configService.get('REDIS_DB', 0),
            tls: isUpstash ? {} : undefined,
          },
        };
      },
    }),
    BullModule.registerQueue(
      { name: 'trip-monitoring' },
      { name: 'notifications' },
      { name: 'positions' },
    ),
  ],
  providers: [QueueService],
  exports: [QueueService, BullModule],
})
export class QueueModule {}