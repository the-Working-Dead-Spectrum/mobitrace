import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RealtimeService } from './realtime.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/realtime',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private realtimeService: RealtimeService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);

    // Optional: authenticate via token in handshake auth
    const token = client.handshake.auth.token || client.handshake.query.token;
    if (token) {
      try {
        const payload = this.jwtService.verify(token, {
          secret: this.configService.get('JWT_SECRET'),
        });
        client.data.user = payload;
      } catch {
        // Token invalid but allow connection for anonymous access
      }
    }
  }

  async handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    await this.realtimeService.cleanupClient(client.id);
  }

  @SubscribeMessage('join-line')
  async handleJoinLine(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lineId: string },
  ) {
    await this.realtimeService.joinLineRoom(client.id, data.lineId);
    client.join(`line:${data.lineId}`);
    return { success: true, room: `line:${data.lineId}` };
  }

  @SubscribeMessage('leave-line')
  async handleLeaveLine(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lineId: string },
  ) {
    await this.realtimeService.leaveLineRoom(client.id, data.lineId);
    client.leave(`line:${data.lineId}`);
    return { success: true };
  }

  @SubscribeMessage('join-vehicle')
  async handleJoinVehicle(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { vehicleId: string },
  ) {
    await this.realtimeService.joinVehicleRoom(client.id, data.vehicleId);
    client.join(`vehicle:${data.vehicleId}`);
    return { success: true, room: `vehicle:${data.vehicleId}` };
  }

  @SubscribeMessage('leave-vehicle')
  async handleLeaveVehicle(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { vehicleId: string },
  ) {
    await this.realtimeService.leaveVehicleRoom(client.id, data.vehicleId);
    client.leave(`vehicle:${data.vehicleId}`);
    return { success: true };
  }

  @SubscribeMessage('join-session')
  async handleJoinSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    await this.realtimeService.joinSessionRoom(client.id, data.sessionId);
    client.join(`session:${data.sessionId}`);
    return { success: true, room: `session:${data.sessionId}` };
  }

  @SubscribeMessage('leave-session')
  async handleLeaveSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    await this.realtimeService.leaveSessionRoom(client.id, data.sessionId);
    client.leave(`session:${data.sessionId}`);
    return { success: true };
  }

  // Server-side broadcast methods (called by other services)
  broadcastPositionUpdate(lineId: string, data: any) {
    this.server.to(`line:${lineId}`).emit('bus.position.updated', data);
  }

  broadcastPositionExpired(lineId: string, data: any) {
    this.server.to(`line:${lineId}`).emit('bus.position.expired', data);
  }

  broadcastTripEndSuspected(sessionId: string, data: any) {
    this.server.to(`session:${sessionId}`).emit('sharing.trip.suspected_end', data);
  }

  broadcastTerminusReached(sessionId: string, data: any) {
    this.server.to(`session:${sessionId}`).emit('sharing.trip.terminus_reached', data);
  }

  broadcastSessionStopped(sessionId: string, data: any) {
    this.server.to(`session:${sessionId}`).emit('sharing.session.stopped', data);
  }

  // Broadcast new active session to all connected clients
  broadcastNewSession(data: any) {
    this.server.emit('sharing.new_session', data);
  }

  // Broadcast to all clients in a specific line room
  broadcastToAll(event: string, data: any) {
    this.server.emit(event, data);
  }
}