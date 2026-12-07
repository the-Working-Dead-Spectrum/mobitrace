import { Injectable } from '@nestjs/common';
import { RedisService } from '../../infrastructure/redis/redis.service';

@Injectable()
export class RealtimeService {
  constructor(private redis: RedisService) {}

  // Room management
  async joinLineRoom(clientId: string, lineId: string) {
    const room = `line:${lineId}`;
    await this.redis.sadd(`room:${room}:clients`, clientId);
    await this.redis.sadd(`client:${clientId}:rooms`, room);
  }

  async leaveLineRoom(clientId: string, lineId: string) {
    const room = `line:${lineId}`;
    await this.redis.srem(`room:${room}:clients`, clientId);
    await this.redis.srem(`client:${clientId}:rooms`, room);
  }

  async joinVehicleRoom(clientId: string, vehicleId: string) {
    const room = `vehicle:${vehicleId}`;
    await this.redis.sadd(`room:${room}:clients`, clientId);
    await this.redis.sadd(`client:${clientId}:rooms`, room);
  }

  async leaveVehicleRoom(clientId: string, vehicleId: string) {
    const room = `vehicle:${vehicleId}`;
    await this.redis.srem(`room:${room}:clients`, clientId);
    await this.redis.srem(`client:${clientId}:rooms`, room);
  }

  async joinSessionRoom(clientId: string, sessionId: string) {
    const room = `session:${sessionId}`;
    await this.redis.sadd(`room:${room}:clients`, clientId);
    await this.redis.sadd(`client:${clientId}:rooms`, room);
  }

  async leaveSessionRoom(clientId: string, sessionId: string) {
    const room = `session:${sessionId}`;
    await this.redis.srem(`room:${room}:clients`, clientId);
    await this.redis.srem(`client:${clientId}:rooms`, room);
  }

  // Get clients in a room
  async getRoomClients(room: string): Promise<string[]> {
    return this.redis.smembers(`room:${room}:clients`);
  }

  // Get rooms for a client
  async getClientRooms(clientId: string): Promise<string[]> {
    return this.redis.smembers(`client:${clientId}:rooms`);
  }

  // Clean up client on disconnect
  async cleanupClient(clientId: string) {
    const rooms = await this.getClientRooms(clientId);
    for (const room of rooms) {
      await this.redis.srem(`room:${room}:clients`, clientId);
    }
    await this.redis.del(`client:${clientId}:rooms`);
  }

  // Broadcast events
  async broadcastToLine(lineId: string, event: string, data: unknown) {
    const room = `line:${lineId}`;
    await this.redis.publish(`room:${room}`, JSON.stringify({ event, data }));
  }

  async broadcastToVehicle(vehicleId: string, event: string, data: unknown) {
    const room = `vehicle:${vehicleId}`;
    await this.redis.publish(`room:${room}`, JSON.stringify({ event, data }));
  }

  async broadcastToSession(sessionId: string, event: string, data: unknown) {
    const room = `session:${sessionId}`;
    await this.redis.publish(`room:${room}`, JSON.stringify({ event, data }));
  }
}