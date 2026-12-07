import { Module } from '@nestjs/common';
import { SharingModule } from '../sharing/sharing.module';
import { TripMonitoringProcessor } from './trip-monitoring.processor';
import { TripMonitoringService } from './trip-monitoring.service';

@Module({
  imports: [SharingModule],
  providers: [TripMonitoringProcessor, TripMonitoringService],
  exports: [TripMonitoringService],
})
export class TripMonitoringModule {}