import { Controller, Get, Post, Put, Delete, Param, Body, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { LinesService } from './lines.service';
import { CreateLineDto, UpdateLineDto, CreateRouteDto, CreateStopDto } from '../../common/validators/dto';

@ApiTags('lines')
@Controller('lines')
export class LinesController {
  constructor(private linesService: LinesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all SOTRA lines' })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  async findAll(@Query('activeOnly') activeOnly?: string) {
    return this.linesService.findAll(activeOnly !== 'false');
  }

  @Get('geojson')
  @ApiOperation({ summary: 'Get all lines as GeoJSON FeatureCollection' })
  async getAllGeoJSON() {
    const lines = await this.linesService.findAll(true);
    return {
      type: 'FeatureCollection',
      features: lines.flatMap((line) =>
        line.routes.map((route) => ({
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
      ),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get line by ID' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  async findById(@Param('id') id: string) {
    return this.linesService.findById(id);
  }

  @Get('code/:code')
  @ApiOperation({ summary: 'Get line by code (e.g., "1", "15")' })
  @ApiParam({ name: 'code', description: 'Line code' })
  async findByCode(@Param('code') code: string) {
    return this.linesService.findByCode(code);
  }

  @Get(':id/geojson')
  @ApiOperation({ summary: 'Get line routes as GeoJSON' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  async getGeoJSON(@Param('id') id: string) {
    return this.linesService.getLineGeoJSON(id);
  }

  @Get(':id/routes/:direction')
  @ApiOperation({ summary: 'Get route with stops for a direction' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  @ApiParam({ name: 'direction', enum: ['aller', 'retour'] })
  async getRoute(@Param('id') id: string, @Param('direction') direction: 'aller' | 'retour') {
    return this.linesService.getRoute(id, direction);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new line' })
  @ApiResponse({ status: 201 })
  async create(@Body() data: CreateLineDto) {
    return this.linesService.create(data);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a line' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  async update(@Param('id') id: string, @Body() data: UpdateLineDto) {
    return this.linesService.update(id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deactivate a line' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  async delete(@Param('id') id: string) {
    await this.linesService.delete(id);
  }

  // Routes
  @Post(':id/routes')
  @ApiOperation({ summary: 'Create a route for a line' })
  @ApiParam({ name: 'id', description: 'Line UUID' })
  async createRoute(@Param('id') id: string, @Body() data: CreateRouteDto) {
    return this.linesService.createRoute(id, data);
  }

  @Put('routes/:routeId')
  @ApiOperation({ summary: 'Update a route' })
  @ApiParam({ name: 'routeId', description: 'Route UUID' })
  async updateRoute(@Param('routeId') routeId: string, @Body() data: Partial<CreateRouteDto>) {
    return this.linesService.updateRoute(routeId, data);
  }

  // Stops
  @Post('routes/:routeId/stops')
  @ApiOperation({ summary: 'Create a stop on a route' })
  @ApiParam({ name: 'routeId', description: 'Route UUID' })
  async createStop(@Param('routeId') routeId: string, @Body() data: CreateStopDto) {
    return this.linesService.createStop(routeId, data);
  }

  @Get('routes/:routeId/stops')
  @ApiOperation({ summary: 'Get all stops for a route' })
  @ApiParam({ name: 'routeId', description: 'Route UUID' })
  async getStops(@Param('routeId') routeId: string) {
    return this.linesService.getStops(routeId);
  }

  @Get('routes/:routeId/terminus')
  @ApiOperation({ summary: 'Get terminus stop for a route' })
  @ApiParam({ name: 'routeId', description: 'Route UUID' })
  async getTerminus(@Param('routeId') routeId: string) {
    return this.linesService.getTerminus(routeId);
  }
}