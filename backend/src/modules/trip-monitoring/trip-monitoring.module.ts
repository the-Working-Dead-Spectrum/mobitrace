import { Module } from '@nestjs/common';
import { TripMonitoringProcessor } from './trip-monitoring.processor';
import { TripMonitoringService } from './trip-monitoring.service';

@Module({
  providers: [TripMonitoringProcessor, TripMonitoringService],
  exports: [TripMonitoringService],
})
export class TripMonitoringModule {}