import { Module } from '@nestjs/common';
import { SharingController } from './sharing.controller';
import { SharingService } from './sharing.service';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  controllers: [SharingController],
  providers: [SharingService],
  imports: [VehiclesModule, NotificationsModule],
  exports: [SharingService],
})
export class SharingModule {}