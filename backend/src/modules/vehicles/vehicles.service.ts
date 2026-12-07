import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService, VehiclePositionData } from '../../infrastructure/redis/redis.service';
import { CreateVehicleDto } from '../../common/validators/dto';

@Injectable()
export class VehiclesService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async findAll(lineId?: string, activeOnly = true) {
    return this.prisma.vehicle.findMany({
      where: {
        ...(lineId && { lineId }),
        ...(activeOnly && { isActive: true }),
      },
      include: { line: true },
      orderBy: { plateNumber: 'asc' },
    });
  }

  async findById(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: { line: true },
    });
    if (!vehicle) throw new NotFoundException(`Vehicle ${id} not found`);
    return vehicle;
  }

  async findByPlateNumber(plateNumber: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { plateNumber },
      include: { line: true },
    });
    if (!vehicle) throw new NotFoundException(`Vehicle ${plateNumber} not found`);
    return vehicle;
  }

  async create(data: CreateVehicleDto) {
    return this.prisma.vehicle.create({
      data,
      include: { line: true },
    });
  }

  async update(id: string, data: Partial<CreateVehicleDto>) {
    await this.findById(id);
    return this.prisma.vehicle.update({
      where: { id },
      data,
      include: { line: true },
    });
  }

  async delete(id: string) {
    await this.findById(id);
    return this.prisma.vehicle.update({ where: { id }, data: { isActive: false } });
  }

  // Position management (Redis cache)
  async updatePosition(vehicleId: string, position: VehiclePositionData) {
    await this.findById(vehicleId);
    await this.redis.setVehiclePosition(vehicleId, position);
    
    // Also persist to database periodically (every 10th position or so)
    const count = await this.redis.incr(`vehicle:position:count:${vehicleId}`);
    if (count % 10 === 0) {
      await this.persistPosition(vehicleId, position);
    }
  }

  async getPosition(vehicleId: string): Promise<VehiclePositionData | null> {
    // Try Redis first
    const cached = await this.redis.getVehiclePosition(vehicleId);
    if (cached) return cached;

    // Fallback to database
    const latest = await this.prisma.vehiclePosition.findFirst({
      where: { vehicleId },
      orderBy: { timestamp: 'desc' },
    });
    return latest ? {
      vehicleId: latest.vehicleId,
      latitude: latest.latitude,
      longitude: latest.longitude,
      altitude: latest.altitude ?? undefined,
      speed: latest.speed ?? undefined,
      heading: latest.heading ?? undefined,
      accuracy: latest.accuracy ?? undefined,
      timestamp: latest.timestamp.toISOString(),
    } : null;
  }

  private async persistPosition(vehicleId: string, position: VehiclePositionData) {
    await this.prisma.vehiclePosition.create({
      data: {
        vehicleId,
        latitude: position.latitude,
        longitude: position.longitude,
        altitude: position.altitude,
        speed: position.speed,
        heading: position.heading,
        accuracy: position.accuracy,
        timestamp: new Date(position.timestamp),
      },
    });
  }

  async getPositionHistory(vehicleId: string, limit = 100) {
    return this.prisma.vehiclePosition.findMany({
      where: { vehicleId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  }

  // Get vehicles with current positions for a line
  async getVehiclesWithPositions(lineId: string) {
    const vehicles = await this.findAll(lineId, true);
    const vehiclesWithPositions = await Promise.all(
      vehicles.map(async (vehicle) => {
        const position = await this.getPosition(vehicle.id);
        return { ...vehicle, position };
      }),
    );
    return vehiclesWithPositions;
  }
}