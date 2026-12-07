import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';

export interface TripMonitoringJobData {
  sessionId: string;
  position: {
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
    accuracy: number;
    timestamp: string;
  };
}

export interface NotificationJobData {
  type: 'trip_end_suspected' | 'terminus_reached' | 'deviation_detected' | 'session_stopped';
  sessionId: string;
  sessionToken: string;
  data?: Record<string, unknown>;
}

export interface PositionJobData {
  sessionId: string;
  vehicleId?: string;
  lineId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy: number;
  timestamp: string;
}

@Injectable()
export class QueueService implements OnModuleInit {
  constructor(
    @InjectQueue('trip-monitoring') private tripMonitoringQueue: Queue,
    @InjectQueue('notifications') private notificationsQueue: Queue,
    @InjectQueue('positions') private positionsQueue: Queue,
    private configService: ConfigService,
  ) {}

  async onModuleInit() {
    console.log('📋 BullMQ queues initialized');
  }

  // Trip Monitoring Jobs
  async addTripMonitoringJob(data: TripMonitoringJobData, delay = 0) {
    return this.tripMonitoringQueue.add('monitor-trip', data, {
      delay,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    });
  }

  async addTripEndCheckJob(sessionId: string, delay: number) {
    return this.tripMonitoringQueue.add('check-trip-end', { sessionId }, {
      delay,
      attempts: 1,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }

  // Notification Jobs
  async addNotificationJob(data: NotificationJobData) {
    return this.notificationsQueue.add('send-notification', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    });
  }

  // Position Processing Jobs
  async addPositionJob(data: PositionJobData) {
    return this.positionsQueue.add('process-position', data, {
      attempts: 2,
      backoff: { type: 'fixed', delay: 500 },
      removeOnComplete: 200,
      removeOnFail: 100,
    });
  }

  // Queue metrics
  async getQueueStats() {
    const [tripMonitoring, notifications, positions] = await Promise.all([
      this.tripMonitoringQueue.getJobCounts(),
      this.notificationsQueue.getJobCounts(),
      this.positionsQueue.getJobCounts(),
    ]);

    return {
      tripMonitoring,
      notifications,
      positions,
    };
  }

  // Cleanup old jobs
  async cleanQueues(gracePeriod = 24 * 60 * 60 * 1000) {
    await Promise.all([
      this.tripMonitoringQueue.clean(gracePeriod, 100, 'completed'),
      this.tripMonitoringQueue.clean(gracePeriod, 100, 'failed'),
      this.notificationsQueue.clean(gracePeriod, 100, 'completed'),
      this.notificationsQueue.clean(gracePeriod, 100, 'failed'),
      this.positionsQueue.clean(gracePeriod, 100, 'completed'),
      this.positionsQueue.clean(gracePeriod, 100, 'failed'),
    ]);
  }
}