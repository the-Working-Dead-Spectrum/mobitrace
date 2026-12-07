import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { QueueService, NotificationJobData } from '../../infrastructure/queues/queue.service';

@Processor('notifications')
@Injectable()
export class NotificationsProcessor extends WorkerHost {
  constructor(private queueService: QueueService) {
    super();
  }

  async process(job: Job<NotificationJobData, any, string>): Promise<any> {
    switch (job.name) {
      case 'send-notification':
        return this.handleNotification(job.data);
      default:
        throw new Error(`Unknown job name: ${job.name}`);
    }
  }

  private async handleNotification(data: NotificationJobData) {
    // In a real app, this would send push notifications, SMS, emails, etc.
    // For now, just log and the real-time gateway handles WebSocket delivery
    console.log(`Notification: ${data.type} for session ${data.sessionId}`);
    
    // Future: integrate with Expo Push, Firebase, SMS gateway, etc.
    // await this.pushService.send(data.sessionToken, { title, body, data });
    
    return { success: true, delivered: true };
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    console.log(`Notification job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    console.error(`Notification job ${job.id} failed:`, err.message);
  }
}