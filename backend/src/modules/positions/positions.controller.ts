import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { PositionsService } from './positions.service';

@ApiTags('positions')
@Controller('positions')
export class PositionsController {
  constructor(private positionsService: PositionsService) {}

  @Get('vehicles/:vehicleId')
  @ApiOperation({ summary: 'Get latest position for a vehicle' })
  @ApiParam({ name: 'vehicleId', description: 'Vehicle UUID' })
  async getVehiclePosition(@Param('vehicleId') vehicleId: string) {
    return this.positionsService.getVehiclePosition(vehicleId);
  }

  @Get('lines/:lineId')
  @ApiOperation({ summary: 'Get latest positions for all vehicles on a line' })
  @ApiParam({ name: 'lineId', description: 'Line UUID' })
  async getLinePositions(@Param('lineId') lineId: string) {
    return this.positionsService.getLinePositions(lineId);
  }

  @Get('sessions/:sessionId')
  @ApiOperation({ summary: 'Get latest position for a sharing session' })
  @ApiParam({ name: 'sessionId', description: 'Session UUID' })
  async getSessionPosition(@Param('sessionId') sessionId: string) {
    return this.positionsService.getSessionPosition(sessionId);
  }

  @Get('sessions/batch')
  @ApiOperation({ summary: 'Get positions for multiple sessions' })
  @ApiQuery({ name: 'ids', description: 'Comma-separated session IDs' })
  async getSessionsPositions(@Query('ids') ids: string) {
    const sessionIds = ids.split(',').filter(Boolean);
    return this.positionsService.getSessionsPositions(sessionIds);
  }

  @Get('lines/:lineId/history')
  @ApiOperation({ summary: 'Get position history for a line' })
  @ApiParam({ name: 'lineId', description: 'Line UUID' })
  @ApiQuery({ name: 'startDate', description: 'ISO date string' })
  @ApiQuery({ name: 'endDate', description: 'ISO date string' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getHistory(
    @Param('lineId') lineId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('limit') limit?: string,
  ) {
    return this.positionsService.getPositionHistory(
      lineId,
      new Date(startDate),
      new Date(endDate),
      limit ? parseInt(limit) : 1000,
    );
  }
}