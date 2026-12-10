import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CreateLineDto, CreateRouteDto, CreateStopDto } from '../../common/validators/dto';

@Injectable()
export class LinesService {
  constructor(private prisma: PrismaService) {}

  // Lines
  async findAll(activeOnly = true) {
    return this.prisma.line.findMany({
      where: activeOnly ? { isActive: true } : {},
      include: {
        routes: {
          where: { isActive: true },
          include: { stops: { orderBy: { sequence: 'asc' } } },
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async findById(id: string) {
    const line = await this.prisma.line.findUnique({
      where: { id },
      include: {
        routes: {
          where: { isActive: true },
          include: { stops: { orderBy: { sequence: 'asc' } } },
        },
        vehicles: { where: { isActive: true } },
      },
    });
    if (!line) throw new NotFoundException(`Line ${id} not found`);
    return line;
  }

  async findByCode(code: string) {
    const line = await this.prisma.line.findUnique({
      where: { code },
      include: {
        routes: {
          where: { isActive: true },
          include: { stops: { orderBy: { sequence: 'asc' } } },
        },
      },
    });
    if (!line) throw new NotFoundException(`Line ${code} not found`);
    return line;
  }

  async create(data: CreateLineDto) {
    return this.prisma.line.create({ data });
  }

  async update(id: string, data: Partial<CreateLineDto>) {
    await this.findById(id);
    return this.prisma.line.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.findById(id);
    return this.prisma.line.update({ where: { id }, data: { isActive: false } });
  }

  // Routes
  async createRoute(lineId: string, data: CreateRouteDto) {
    await this.findById(lineId);
    return this.prisma.route.create({
      data: {
        ...data,
        lineId,
        geometry: (data as any).geometry,
      } as any,
    });
  }

  async getRoute(lineId: string, direction: 'aller' | 'retour') {
    return this.prisma.route.findUnique({
      where: { lineId_direction: { lineId, direction } },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
  }

  async updateRoute(id: string, data: Partial<CreateRouteDto>) {
    return this.prisma.route.update({
      where: { id },
      data: (data.geometry ? { ...data, geometry: (data as any).geometry } : data) as any,
    });
  }

  // Stops
  async createStop(routeId: string, data: CreateStopDto) {
    return this.prisma.stop.create({
      data: {
        ...data,
        routeId,
        geometry: (data as any).geometry,
      } as any,
    });
  }

  async getStops(routeId: string) {
    return this.prisma.stop.findMany({
      where: { routeId },
      orderBy: { sequence: 'asc' },
    });
  }

  async getTerminus(routeId: string) {
    return this.prisma.stop.findFirst({
      where: { routeId, isTerminus: true },
      orderBy: { sequence: 'desc' },
    });
  }

  // GeoJSON export for map
  async getLineGeoJSON(lineId: string) {
    const line = await this.findById(lineId);
    return {
      type: 'FeatureCollection',
      features: line.routes.map((route) => ({
        type: 'Feature',
        geometry: (route as any).geometry,
        properties: {
          lineId: line.id,
          lineCode: line.code,
          lineName: line.name,
          lineColor: line.color,
          direction: route.direction,
          distance: route.distance,
          duration: route.duration,
        },
      })),
    };
  }
}