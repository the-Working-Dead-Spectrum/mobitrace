import { Injectable } from '@nestjs/common';
import { QueueService, NotificationJobData } from '../../infrastructure/queues/queue.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private queue: QueueService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  // Send real-time notification via WebSocket
  async notifyTripEndSuspected(sessionId: string, sessionToken: string, data?: Record<string, unknown>) {
    this.realtimeGateway.broadcastTripEndSuspected(sessionId, { sessionToken, ...data });
    await this.queue.addNotificationJob({
      type: 'trip_end_suspected',
      sessionId,
      sessionToken,
      data,
    });
  }

  async notifyTerminusReached(sessionId: string, sessionToken: string, data?: Record<string, unknown>) {
    this.realtimeGateway.broadcastTerminusReached(sessionId, { sessionToken, ...data });
    await this.queue.addNotificationJob({
      type: 'terminus_reached',
      sessionId,
      sessionToken,
      data,
    });
  }

  async notifyDeviationDetected(sessionId: string, sessionToken: string, data?: Record<string, unknown>) {
    this.realtimeGateway.broadcastTripEndSuspected(sessionId, { sessionToken, type: 'deviation', ...data });
    await this.queue.addNotificationJob({
      type: 'deviation_detected',
      sessionId,
      sessionToken,
      data,
    });
  }

  async notifySessionStopped(sessionId: string, sessionToken: string, data?: Record<string, unknown>) {
    this.realtimeGateway.broadcastSessionStopped(sessionId, { sessionToken, ...data });
    await this.queue.addNotificationJob({
      type: 'session_stopped',
      sessionId,
      sessionToken,
      data,
    });
  }

  // Broadcast position updates to line subscribers
  async broadcastPosition(lineId: string, data: any) {
    this.realtimeGateway.broadcastPositionUpdate(lineId, data);
  }

  async broadcastPositionExpired(lineId: string, data: any) {
    this.realtimeGateway.broadcastPositionExpired(lineId, data);
  }
}