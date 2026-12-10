// API Types for MobiTrace

// Base types
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// Lines
export interface Line extends BaseEntity {
  code: string;
  name: string;
  description: string | null;
  color: string;
  isActive: boolean;
  routes?: Route[];
  vehicles?: Vehicle[];
}

export interface Route extends BaseEntity {
  lineId: string;
  line?: Line;
  direction: 'aller' | 'retour';
  geometry: GeoJSON.LineString;
  distance: number;
  duration: number;
  isActive: boolean;
  stops?: Stop[];
}

export interface Stop extends BaseEntity {
  routeId: string;
  route?: Route;
  name: string;
  code: string;
  sequence: number;
  geometry: GeoJSON.Point;
  isTerminus: boolean;
}

// Vehicles
export type VehicleType = 'BUS' | 'ARTICULATED_BUS' | 'MINIBUS';

export interface Vehicle extends BaseEntity {
  plateNumber: string;
  lineId: string;
  line?: Line;
  type: VehicleType;
  capacity: number | null;
  isActive: boolean;
}

export interface VehiclePosition {
  vehicleId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp: string;
}

// Sharing Sessions
export type SharingStatus = 
  | 'PENDING' 
  | 'ACTIVE' 
  | 'SUSPECTED_END' 
  | 'TERMINUS_REACHED' 
  | 'STOPPED' 
  | 'EXPIRED';

export type DestinationType = 'terminus' | 'stop';

export interface SharingSession extends BaseEntity {
  sessionToken: string;
  lineId: string;
  line?: Line;
  vehicleId?: string;
  vehicle?: Vehicle;
  routeId?: string;
  route?: Route;
  direction?: 'aller' | 'retour';
  status: SharingStatus;
  contributorId?: string;
  contributorName?: string;
  consentGiven: boolean;
  consentAt?: string;
  startedAt?: string;
  endedAt?: string;
  terminusReachedAt?: string;
  suspectedEndAt?: string;
  lastPositionAt?: string;
  lastLatitude?: number;
  lastLongitude?: number;
  lastAccuracy?: number;
  totalPositions: number;
  positions?: SharedPosition[];
  destinationType?: DestinationType;
  alightingStopId?: string;
  alightingStopName?: string;
  alightingAt?: string;
}

export interface SharedPosition extends BaseEntity {
  sessionId: string;
  session?: SharingSession;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy: number;
  isValidated: boolean;
  timestamp: string;
}

// Trip Events
export interface TripEvent extends BaseEntity {
  sessionId: string;
  session?: SharingSession;
  eventType: 'suspected_end' | 'terminus_reached' | 'deviation_detected' | 'stopped';
  description?: string;
  metadata?: Record<string, unknown>;
}

// Contributors
export interface Contributor extends BaseEntity {
  deviceId: string;
  name?: string;
  phone?: string;
  totalSessions: number;
  totalDistance: number;
  isActive: boolean;
}

// DTOs
export interface CreateLineDto {
  code: string;
  name: string;
  description?: string;
  color?: string;
}

export interface CreateRouteDto {
  direction: 'aller' | 'retour';
  geometry: GeoJSON.LineString;
  distance: number;
  duration: number;
}

export interface CreateStopDto {
  name: string;
  code: string;
  sequence: number;
  geometry: GeoJSON.Point;
  isTerminus?: boolean;
}

export interface CreateVehicleDto {
  plateNumber: string;
  lineId: string;
  type?: VehicleType;
  capacity?: number;
}

export interface CreateSharingSessionDto {
  lineId: string;
  vehicleId?: string;
  routeId?: string;
  direction?: 'aller' | 'retour';
  contributorName?: string;
  destinationType?: DestinationType;
  alightingStopId?: string;
  alightingStopName?: string;
}

export interface SharePositionDto {
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy: number;
  timestamp: string;
}

export interface StopSharingDto {
  reason?: string;
  alightingStopId?: string;
  alightingStopName?: string;
}

export interface SessionStats {
  session: SharingSession;
  totalPositions: number;
  totalDistanceKm: number;
  durationMinutes: number;
  averageSpeed: number;
}

// WebSocket Events
export interface BusPositionUpdatedEvent {
  vehicleId: string;
  lineId: string;
  plateNumber: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

export interface BusPositionExpiredEvent {
  vehicleId: string;
  lineId: string;
}

export interface TripEndSuspectedEvent {
  sessionId: string;
  sessionToken: string;
  reason: string;
}

export interface TerminusReachedEvent {
  sessionId: string;
  sessionToken: string;
  terminusName: string;
}

export interface SessionStoppedEvent {
  sessionId: string;
  sessionToken: string;
  reason?: string;
}

// Map types
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapViewport {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
}

// PWA types
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Notification types
export type ToastType = 'success' | 'warning' | 'danger' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}