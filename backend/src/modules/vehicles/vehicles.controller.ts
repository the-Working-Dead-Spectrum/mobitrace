import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from '../../common/validators/dto';

@ApiTags('vehicles')
@Controller('vehicles')
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all vehicles' })
  @ApiQuery({ name: 'lineId', required: false })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  async findAll(@Query('lineId') lineId?: string, @Query('activeOnly') activeOnly?: string) {
    return this.vehiclesService.findAll(lineId, activeOnly !== 'false');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle by ID' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  async findById(@Param('id') id: string) {
    return this.vehiclesService.findById(id);
  }

  @Get('plate/:plateNumber')
  @ApiOperation({ summary: 'Get vehicle by plate number' })
  @ApiParam({ name: 'plateNumber', description: 'Vehicle plate number' })
  async findByPlateNumber(@Param('plateNumber') plateNumber: string) {
    return this.vehiclesService.findByPlateNumber(plateNumber);
  }

  @Get(':id/position')
  @ApiOperation({ summary: 'Get current vehicle position' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  async getPosition(@Param('id') id: string) {
    return this.vehiclesService.getPosition(id);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get vehicle position history' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getHistory(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.vehiclesService.getPositionHistory(id, limit ? parseInt(limit) : 100);
  }

  @Get('line/:lineId/with-positions')
  @ApiOperation({ summary: 'Get vehicles with positions for a line' })
  @ApiParam({ name: 'lineId', description: 'Line UUID' })
  async getWithPositions(@Param('lineId') lineId: string) {
    return this.vehiclesService.getVehiclesWithPositions(lineId);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new vehicle' })
  @ApiResponse({ status: 201 })
  async create(@Body() data: CreateVehicleDto) {
    return this.vehiclesService.create(data);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update vehicle' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  async update(@Param('id') id: string, @Body() data: Partial<CreateVehicleDto>) {
    return this.vehiclesService.update(id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate vehicle' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  async delete(@Param('id') id: string) {
    await this.vehiclesService.delete(id);
  }
}