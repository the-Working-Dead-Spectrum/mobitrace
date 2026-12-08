import { Module } from '@nestjs/common';
import { SharingController } from './sharing.controller';
import { SharingService } from './sharing.service';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  controllers: [SharingController],
  providers: [SharingService],
  imports: [VehiclesModule, NotificationsModule, RealtimeModule],
  exports: [SharingService],
})
export class SharingModule {}