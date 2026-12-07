import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './infrastructure/database/prisma.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { QueueModule } from './infrastructure/queues/queue.module';
import { LinesModule } from './modules/lines/lines.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { SharingModule } from './modules/sharing/sharing.module';
import { PositionsModule } from './modules/positions/positions.module';
import { TripMonitoringModule } from './modules/trip-monitoring/trip-monitoring.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
// import { NotificationsModule } from './modules/notifications/notifications.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    PrismaModule,
    RedisModule,
    QueueModule,
    LinesModule,
    VehiclesModule,
    SharingModule,
    PositionsModule,
    TripMonitoringModule,
    RealtimeModule,
    // NotificationsModule,
  ],
})
export class AppModule {}