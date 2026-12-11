import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { SharingService } from './sharing.service';
import { CreateSharingSessionDto, SharePositionDto, StopSharingDto } from '../../common/validators/dto';

@ApiTags('sharing')
@Controller('sharing')
export class SharingController {
  constructor(private sharingService: SharingService) {}

  @Post('sessions')
  @ApiOperation({ summary: 'Start a new GPS sharing session' })
  @ApiResponse({ status: 201 })
  async startSession(@Body() data: CreateSharingSessionDto) {
    return this.sharingService.startSession(data);
  }

  @Get('sessions/token/:token')
  @ApiOperation({ summary: 'Get session by public token (for PWA)' })
  @ApiParam({ name: 'token', description: 'Session public token' })
  async getByToken(@Param('token') token: string) {
    return this.sharingService.getSessionByToken(token);
  }

  @Get('sessions/active')
  @ApiOperation({ summary: 'Get all active sharing sessions' })
  async getAllActiveSessions() {
    return this.sharingService.getAllActiveSessions();
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get session by ID' })
  @ApiParam({ name: 'id', description: 'Session UUID' })
  async getById(@Param('id') id: string) {
    return this.sharingService.getSessionById(id);
  }

  @Post('sessions/:id/consent')
  @ApiOperation({ summary: 'Give consent and activate sharing' })
  @ApiParam({ name: 'id', description: 'Session UUID' })
  async giveConsent(@Param('id') id: string) {
    return this.sharingService.giveConsent(id);
  }

  @Post('sessions/:id/position')
  @ApiOperation({ summary: 'Share GPS position' })
  @ApiParam({ name: 'id', description: 'Session UUID' })
  async sharePosition(@Param('id') id: string, @Body() data: SharePositionDto) {
    return this.sharingService.sharePosition(id, data);
  }

  @Post('sessions/:id/stop')
  @ApiOperation({ summary: 'Stop sharing session' })
  @ApiParam({ name: 'id', description: 'Session UUID' })
  async stopSession(@Param('id') id: string, @Body() data: StopSharingDto) {
    return this.sharingService.stopSession(id, data);
  }

  @Post('sessions/stop-all')
  @ApiOperation({ summary: 'Stop and delete all existing sharing sessions (admin cleanup)' })
  async stopAllSessions() {
    return this.sharingService.stopAllActiveSessions();
  }

  @Get('sessions/:id/stats')
  @ApiOperation({ summary: 'Get session statistics' })
  @ApiParam({ name: 'id', description: 'Session UUID' })
  async getStats(@Param('id') id: string) {
    return this.sharingService.getSessionStats(id);
  }

  @Get('sessions/active-by-line')
  @ApiOperation({ summary: 'Get active sharing sessions aggregated by line/direction (for tracking map)' })
  async getActiveSessionsByLine() {
    return this.sharingService.getActiveSessionsByLine();
  }

  @Get('lines/:lineId/active')
  @ApiOperation({ summary: 'Get active sharing sessions for a line' })
  @ApiParam({ name: 'lineId', description: 'Line UUID' })
  async getActiveSessions(@Param('lineId') lineId: string) {
    return this.sharingService.getActiveSessions(lineId);
  }
}