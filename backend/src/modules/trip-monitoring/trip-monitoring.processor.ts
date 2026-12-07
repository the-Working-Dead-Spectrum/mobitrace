import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { TripMonitoringService } from './trip-monitoring.service';
import { QueueService, TripMonitoringJobData } from '../../infrastructure/queues/queue.service';

@Processor('trip-monitoring')
@Injectable()
export class TripMonitoringProcessor extends WorkerHost {
  constructor(
    private tripMonitoringService: TripMonitoringService,
    private queueService: QueueService,
  ) {
    super();
  }

  async process(job: Job<TripMonitoringJobData, any, string>): Promise<any> {
    switch (job.name) {
      case 'monitor-trip':
        return this.handleMonitorTrip(job.data);
      case 'check-trip-end':
        return this.handleCheckTripEnd(job.data);
      default:
        throw new Error(`Unknown job name: ${job.name}`);
    }
  }

  private async handleMonitorTrip(data: TripMonitoringJobData) {
    await this.tripMonitoringService.processPosition(data);
    return { success: true };
  }

  private async handleCheckTripEnd(data: { sessionId: string }) {
    // This is called after immobilization timeout to confirm trip end
    // The actual check is done in processPosition, this is just a trigger
    return { success: true, checked: true };
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    console.log(`Trip monitoring job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    console.error(`Trip monitoring job ${job.id} failed:`, err.message);
  }
}