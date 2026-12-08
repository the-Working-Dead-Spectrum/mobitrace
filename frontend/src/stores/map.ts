import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap, LngLatLike, MapOptions } from 'maplibre-gl';
import type { Line, Route, Stop, Vehicle, VehiclePosition, SharingSession } from '@/types/api';
import { linesApi, vehiclesApi, positionsApi, sharingApi } from '@/services/api';

export const useMapStore = defineStore('map', () => {
  // State
  const map = ref<MapLibreMap | null>(null);
  const mapContainer = ref<HTMLElement | null>(null);
  const isInitialized = ref(false);
  const isLoading = ref(false);

  // Map data
  const lines = ref<Line[]>([]);
  const selectedLine = ref<Line | null>(null);
  const selectedRoute = ref<Route | null>(null);
  const vehicles = ref<Vehicle[]>([]);
  const vehiclePositions = ref<Map<string, VehiclePosition>>(new Map());
  const activeSessions = ref<SharingSession[]>([]);

  // UI state
  const center = ref<LngLatLike>([-4.006, 5.348]); // Abidjan center
  const zoom = ref(12);
  const bearing = ref(0);
  const pitch = ref(0);
  const followUser = ref(false);
  const showVehicles = ref(true);
  const showRoutes = ref(true);
  const showStops = ref(false);

  // Location
  const userLocation = ref<GeolocationPosition | null>(null);
  const locationError = ref<string | null>(null);
  const locationWatchId = ref<number | null>(null);

  // Computed
  const activeVehicles = computed(() =>
    vehicles.value.filter((v) => vehiclePositions.value.has(v.id))
  );

  const lineGeoJSON = computed(() => {
    if (!selectedLine.value?.routes) return null;
    return {
      type: 'FeatureCollection',
      features: selectedLine.value.routes.map((route) => ({
        type: 'Feature',
        geometry: route.geometry,
        properties: {
          lineId: selectedLine.value!.id,
          lineCode: selectedLine.value!.code,
          lineName: selectedLine.value!.name,
          lineColor: selectedLine.value!.color,
          direction: route.direction,
        },
      })),
    };
  });

  // Actions
  function initialize(container: HTMLElement) {
    if (isInitialized.value || map.value) return;

    mapContainer.value = container;

    const mapOptions: MapOptions = {
      container,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: center.value,
      zoom: zoom.value,
      bearing: bearing.value,
      pitch: pitch.value,
      antialias: true,
      preserveDrawingBuffer: false,
    };

    map.value = new maplibregl.Map(mapOptions);

    map.value.addControl(new maplibregl.NavigationControl(), 'top-right');

    map.value.on('load', () => {
      isInitialized.value = true;
      setupMapLayers();
      loadLines();
    });

    map.value.on('moveend', () => {
      if (map.value) {
        center.value = map.value.getCenter().toArray();
        zoom.value = map.value.getZoom();
        bearing.value = map.value.getBearing();
        pitch.value = map.value.getPitch();
      }
    });
  }

  function setupMapLayers() {
    if (!map.value) return;

    map.value.addSource('lines', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.value.addSource('vehicles', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.value.addSource('stops', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.value.addLayer({
      id: 'line-routes-casing',
      type: 'line',
      source: 'lines',
      paint: {
        'line-color': '#ffffff',
        'line-width': 6,
        'line-opacity': 0.5,
      },
      filter: ['==', '$type', 'LineString'],
    });

    map.value.addLayer({
      id: 'line-routes',
      type: 'line',
      source: 'lines',
      paint: {
        'line-color': ['get', 'lineColor'],
        'line-width': 4,
        'line-opacity': 0.8,
      },
      filter: ['==', '$type', 'LineString'],
    });

    map.value.addLayer({
      id: 'vehicles',
      type: 'symbol',
      source: 'vehicles',
      layout: {
        'icon-image': 'bus',
        'icon-size': 0.8,
        'icon-allow-overlap': true,
        'icon-rotate': ['get', 'heading'],
        'icon-rotation-alignment': 'map',
        'text-field': ['get', 'plateNumber'],
        'text-size': 10,
        'text-offset': [0, 1.5],
        'text-anchor': 'top',
        'text-font': ['Open Sans Regular'],
      },
      paint: {
        'icon-color': ['get', 'color'],
        'text-color': '#ffffff',
        'text-halo-color': '#000000',
        'text-halo-width': 1,
      },
    });

    map.value.addLayer({
      id: 'stops',
      type: 'circle',
      source: 'stops',
      paint: {
        'circle-radius': 6,
        'circle-color': '#123C43',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff',
      },
      filter: ['==', '$type', 'Point'],
    });

    if (!map.value.hasImage('bus')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FF6B35';
      ctx.beginPath();
      ctx.roundRect(8, 16, 48, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(20, 52, 6, 0, Math.PI * 2);
      ctx.arc(44, 52, 6, 0, Math.PI * 2);
      ctx.fill();
      map.value.addImage('bus', canvas);
    }
  }

  async function loadLines() {
    isLoading.value = true;
    try {
      const response = await linesApi.getAll(true);
      const data = response.data.data || response.data;
      lines.value = data.map((l: any) => ({
        ...l,
        routes: l.routes?.map((r: any) => ({
          ...r,
          geometry: r.geometry || { type: 'LineString', coordinates: [] },
        })) || [],
      }));
      updateLinesSource();
    } catch (error) {
      console.error('Failed to load lines:', error);
    } finally {
      isLoading.value = false;
    }
  }

  function updateLinesSource() {
    if (!map.value) return;

    const features = lines.value.flatMap((line) =>
      line.routes?.map((route) => ({
        type: 'Feature',
        geometry: route.geometry || { type: 'LineString', coordinates: [] },
        properties: {
          lineId: line.id,
          lineCode: line.code,
          lineName: line.name,
          lineColor: line.color,
          direction: route.direction,
        },
      })) || []
    );

    const source = map.value.getSource('lines') as maplibregl.GeoJSONSource;
    if (source) {
      source.setData({ type: 'FeatureCollection', features });
    }
  }

  async function selectLine(lineId: string) {
    const line = lines.value.find((l) => l.id === lineId);
    if (!line) return;

    selectedLine.value = line;

    try {
      const response = await linesApi.getGeoJSON(lineId);
      const geojson = response.data.data || response.data;
      selectedLine.value = {
        ...line,
        routes: geojson.features.map((f: any) => ({
          id: f.properties.lineId + '_' + f.properties.direction,
          lineId: line.id,
          direction: f.properties.direction,
          geometry: f.geometry,
          distance: f.properties.distance || 0,
          duration: f.properties.duration || 0,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
      };
      updateLinesSource();
    } catch (error) {
      console.error('Failed to load line details:', error);
    }
  }

  async function loadVehicles(lineId: string) {
    try {
      const response = await vehiclesApi.getWithPositions(lineId);
      const data = response.data.data || response.data;
      vehicles.value = data.map((v: any) => ({
        ...v,
        line: v.line || { id: lineId, code: '', name: '', color: '#123C43' },
      }));
      // Populate position cache so buses show immediately on initial load
      data.forEach((v: any) => {
        if (v.position) {
          vehiclePositions.value.set(v.id, {
            vehicleId: v.id,
            latitude: v.position.latitude,
            longitude: v.position.longitude,
            altitude: v.position.altitude,
            speed: v.position.speed,
            heading: v.position.heading,
            accuracy: v.position.accuracy,
            timestamp: v.position.timestamp,
          });
        }
      });
      updateVehiclesSource();
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  }

  async function loadActiveSessions(lineId: string) {
    try {
      const response = await sharingApi.getActiveByLine(lineId);
      const data = response.data.data || response.data;
      activeSessions.value = data;
      
      // Extract vehicles and positions from active sessions
      const sessionVehicles: Vehicle[] = [];
      const sessionPositions = new Map<string, VehiclePosition>();
      
      data.forEach((session: any) => {
        if (session.vehicle) {
          sessionVehicles.push({
            ...session.vehicle,
            line: { id: lineId, code: '', name: '', color: '#123C43' },
          });
          
          // Use last position from session if available
          if (session.positions && session.positions.length > 0) {
            const lastPos = session.positions[0];
            sessionPositions.set(session.vehicle.id, {
              vehicleId: session.vehicle.id,
              latitude: lastPos.latitude,
              longitude: lastPos.longitude,
              altitude: lastPos.altitude,
              speed: lastPos.speed,
              heading: lastPos.heading,
              accuracy: lastPos.accuracy,
              timestamp: lastPos.timestamp,
            });
          } else if (session.lastLatitude && session.lastLongitude) {
            // Fallback to lastLatitude/lastLongitude from session
            sessionPositions.set(session.vehicle.id, {
              vehicleId: session.vehicle.id,
              latitude: session.lastLatitude,
              longitude: session.lastLongitude,
              accuracy: session.lastAccuracy,
              timestamp: session.lastPositionAt || new Date().toISOString(),
            });
          }
        }
      });
      
      vehicles.value = sessionVehicles;
      vehiclePositions.value = sessionPositions;
      updateVehiclesSource();
    } catch (error) {
      console.error('Failed to load active sessions:', error);
    }
  }

  function updateVehiclesSource() {
    if (!map.value) return;

    const features = vehicles.value
      .filter((v) => showVehicles.value)
      .map((vehicle) => {
        const position = vehiclePositions.value.get(vehicle.id);
        if (!position) return null;

        return {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [position.longitude, position.latitude],
          },
          properties: {
            id: vehicle.id,
            plateNumber: vehicle.plateNumber,
            heading: position.heading || 0,
            color: vehicle.line?.color || '#123C43',
          },
        };
      })
      .filter(Boolean);

    const source = map.value.getSource('vehicles') as maplibregl.GeoJSONSource;
    if (source) {
      source.setData({ type: 'FeatureCollection', features });
    }
  }

  function updateVehiclePosition(vehicleId: string, position: VehiclePosition) {
    vehiclePositions.value.set(vehicleId, position);
    updateVehiclesSource();
  }

  function updateSessionPosition(sessionId: string, position: { latitude: number; longitude: number; accuracy: number }) {
    // Placeholder for session position updates
  }

  async function loadStops(routeId: string) {
    if (!showStops.value) return;

    try {
      const response = await positionsApi.getVehicle(routeId);
      // Fallback: stops not exposed via dedicated endpoint yet
    } catch (error) {
      console.error('Failed to load stops:', error);
    }
  }

  function setCenter(lngLat: LngLatLike, options?: { animate?: boolean; duration?: number }) {
    if (!map.value) return;
    if (options?.animate) {
      map.value.flyTo({ center: lngLat, duration: options.duration || 1000 });
    } else {
      map.value.jumpTo({ center: lngLat });
    }
  }

  function setZoom(level: number, options?: { animate?: boolean }) {
    if (!map.value) return;
    if (options?.animate) {
      map.value.flyTo({ zoom: level });
    } else {
      map.value.jumpTo({ zoom: level });
    }
  }

  function fitBounds(bounds: maplibregl.LngLatBoundsLike, padding = 50) {
    if (!map.value) return;
    map.value.fitBounds(bounds, { padding, duration: 1000 });
  }

  function startLocationWatch() {
    if (!navigator.geolocation) {
      locationError.value = 'Géolocalisation non supportée';
      return;
    }

    locationWatchId.value = navigator.geolocation.watchPosition(
      (position) => {
        userLocation.value = position;
        locationError.value = null;

        if (followUser.value && map.value) {
          map.value.jumpTo({
            center: [position.coords.longitude, position.coords.latitude],
          });
        }
      },
      (error) => {
        locationError.value = getLocationErrorMessage(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
      }
    );
  }

  function stopLocationWatch() {
    if (locationWatchId.value !== null) {
      navigator.geolocation.clearWatch(locationWatchId.value);
      locationWatchId.value = null;
    }
  }

  function setFollowUser(follow: boolean) {
    followUser.value = follow;
    if (follow && userLocation.value) {
      setCenter([
        userLocation.value.coords.longitude,
        userLocation.value.coords.latitude,
      ]);
    }
  }

  function getLocationErrorMessage(error: GeolocationPositionError): string {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'Permission de localisation refusée';
      case error.POSITION_UNAVAILABLE:
        return 'Position non disponible';
      case error.TIMEOUT:
        return 'Délai d\'attente dépassé';
      default:
        return 'Erreur de géolocalisation';
    }
  }

  function cleanup() {
    stopLocationWatch();
    if (map.value) {
      map.value.remove();
      map.value = null;
    }
    isInitialized.value = false;
  }

  watch(vehiclePositions, () => {
    updateVehiclesSource();
  }, { deep: true });

  return {
    map,
    mapContainer,
    isInitialized,
    isLoading,
    lines,
    selectedLine,
    selectedRoute,
    vehicles,
    vehiclePositions,
    activeSessions,
    center,
    zoom,
    bearing,
    pitch,
    followUser,
    showVehicles,
    showRoutes,
    showStops,
    userLocation,
    locationError,
    activeVehicles,
    lineGeoJSON,
    initialize,
    loadLines,
    selectLine,
    loadVehicles,
    loadActiveSessions,
    updateVehiclePosition,
    updateSessionPosition,
    loadStops,
    setCenter,
    setZoom,
    fitBounds,
    startLocationWatch,
    stopLocationWatch,
    setFollowUser,
    cleanup,
  };
});