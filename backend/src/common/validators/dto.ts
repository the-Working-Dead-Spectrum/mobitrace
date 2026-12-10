import { IsString, IsOptional, IsNumber, IsEnum, IsBoolean, Min, Max, ValidateNested, IsLatitude, IsLongitude } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum SharingStatus {
  PENDING      = 'PENDING',
  ACTIVE       = 'ACTIVE',
  SUSPECTED_END = 'SUSPECTED_END',
  TERMINUS_REACHED = 'TERMINUS_REACHED',
  STOPPED      = 'STOPPED',
  EXPIRED      = 'EXPIRED',
}

export enum DestinationType {
  TERMINUS = 'terminus',
  STOP = 'stop',
}

export enum VehicleType {
  BUS = 'BUS',
  ARTICULATED_BUS = 'ARTICULATED_BUS',
  MINIBUS = 'MINIBUS',
}

export class CreateLineDto {
  @ApiProperty({ example: '1' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Yopougon - Plateau' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Ligne principale Yopougon vers Plateau' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '#FF6B35' })
  @IsOptional()
  @IsString()
  color?: string;
}

export class UpdateLineDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateRouteDto {
  @ApiProperty({ example: 'aller' })
  @IsString()
  @IsEnum(['aller', 'retour'])
  direction: 'aller' | 'retour';

  @ApiProperty({ description: 'GeoJSON LineString geometry' })
  @ValidateNested()
  @Type(() => Object)
  geometry: GeoJSON.LineString;

  @ApiProperty({ example: 15000 })
  @IsNumber()
  @Min(0)
  distance: number;

  @ApiProperty({ example: 45 })
  @IsNumber()
  @Min(1)
  duration: number;
}

export class CreateStopDto {
  @ApiProperty({ example: 'Yopougon terminus' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'YPG001' })
  @IsString()
  code: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  sequence: number;

  @ApiProperty({ description: 'GeoJSON Point geometry' })
  @ValidateNested()
  @Type(() => Object)
  geometry: GeoJSON.Point;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isTerminus?: boolean;
}

export class CreateVehicleDto {
  @ApiProperty({ example: 'AB-123-CD' })
  @IsString()
  plateNumber: string;

  @ApiProperty()
  @IsString()
  lineId: string;

  @ApiPropertyOptional({ enum: VehicleType })
  @IsOptional()
  @IsEnum(VehicleType)
  type?: VehicleType;

  @ApiPropertyOptional({ example: 70 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  capacity?: number;
}

export class CreateSharingSessionDto {
  @ApiProperty()
  @IsString()
  lineId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  vehicleId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  routeId?: string;

  @ApiPropertyOptional({ enum: ['aller', 'retour'] })
  @IsOptional()
  @IsEnum(['aller', 'retour'])
  direction?: 'aller' | 'retour';

  @ApiPropertyOptional({ enum: DestinationType })
  @IsOptional()
  @IsEnum(DestinationType)
  destinationType?: DestinationType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  alightingStopId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  alightingStopName?: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  contributorName?: string;
}

export class SharePositionDto {
  @ApiProperty({ example: 5.36 })
  @IsNumber()
  @IsLatitude()
  latitude: number;

  @ApiProperty({ example: -4.01 })
  @IsNumber()
  @IsLongitude()
  longitude: number;

  @ApiPropertyOptional({ example: 25 })
  @IsOptional()
  @IsNumber()
  altitude?: number;

  @ApiPropertyOptional({ example: 35 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  speed?: number;

  @ApiPropertyOptional({ example: 180 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(360)
  heading?: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  accuracy: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @IsString()
  timestamp: string;
}

export class StopSharingDto {
  @ApiPropertyOptional({ example: 'User stopped sharing' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  alightingStopId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  alightingStopName?: string;
}