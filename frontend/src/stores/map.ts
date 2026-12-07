import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap, LngLatLike, MapOptions } from 'maplibre-gl';
import type { Line, Route, Stop, Vehicle, VehiclePosition } from '@/types/api';
import { api } from '@/services/api';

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
  
  // UI state
  const center = ref<LngLatLike>([-3.996, 5.348]); // Abidjan center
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
    vehicles.value.filter(v => vehiclePositions.value.has(v.id))
  );

  const lineGeoJSON = computed(() => {
    if (!selectedLine.value?.routes) return null;
    return {
      type: 'FeatureCollection',
      features: selectedLine.value.routes.map(route => ({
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
        sources: {
          'osm': {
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

    // Use MapTiler if key available
    const mapTilerKey = import.meta.env.VITE_MAPTILER_KEY;
    if (mapTilerKey) {
      mapOptions.style = `https://api.maptiler.com/maps/streets/style.json?key=${mapTilerKey}`;
    }

    map.value = new maplibregl.Map(mapOptions);
    
    map.value.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.value.addControl(new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      showUserLocation: true,
    }), 'top-right');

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

    // Sync map interactions with store
    map.value.on('click', (e) => {
      // Handle map clicks
    });
  }

  function setupMapLayers() {
    if (!map.value) return;

    // Add source for lines
    map.value.addSource('lines', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    // Add source for vehicles
    map.value.addSource('vehicles', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    // Add source for stops
    map.value.addSource('stops', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    // Layer: Line routes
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

    // Layer: Line route casing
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

    // Layer: Vehicles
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

    // Layer: Stops
    map.value.addLayer({
      id: 'stops',
      type: 'circle',
      source: 'stops',
      paint: {
        'circle-radius': 6,
        'circle-color': '#FF6B35',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff',
      },
      filter: ['==', '$type', 'Point'],
    });

    // Layer: Stop labels
    map.value.addLayer({
      id: 'stop-labels',
      type: 'symbol',
      source: 'stops',
      layout: {
        'text-field': ['get', 'name'],
        'text-size': 10,
        'text-offset': [0, 1.2],
        'text-anchor': 'top',
        'text-font': ['Open Sans Regular'],
      },
      paint: {
        'text-color': '#333333',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1,
      },
    });

    // Add bus icon
    if (!map.value.hasImage('bus')) {
      // Create a simple bus icon programmatically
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
      const response = await api.get('/lines');
      lines.value = response.data.data || response.data;
      
      // Update map source
      updateLinesSource();
    } catch (error) {
      console.error('Failed to load lines:', error);
    } finally {
      isLoading.value = false;
    }
  }

  function updateLinesSource() {
    if (!map.value) return;
    
    const features = lines.value.flatMap(line => 
      line.routes?.map(route => ({
        type: 'Feature',
        geometry: route.geometry,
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
    const line = lines.value.find(l => l.id === lineId);
    if (!line) return;
    
    selectedLine.value = line;
    
    // Load route details
    try {
      const response = await api.get(`/lines/${lineId}/geojson`);
      selectedLine.value = { ...line, routes: response.data.features };
      updateLinesSource();
    } catch (error) {
      console.error('Failed to load line details:', error);
    }
  }

  async function loadVehicles(lineId: string) {
    try {
      const response = await api.get(`/vehicles/line/${lineId}/with-positions`);
      vehicles.value = response.data.data || response.data;
      updateVehiclesSource();
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  }

  function updateVehiclesSource() {
    if (!map.value) return;
    
    const features = vehicles.value
      .filter(v => showVehicles.value)
      .map(vehicle => {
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
            color: vehicle.line?.color || '#FF6B35',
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
    // Handle sharing session position updates
    // Could add a separate layer for active sharing sessions
  }

  async function loadStops(routeId: string) {
    if (!showStops.value) return;
    
    try {
      const response = await api.get(`/routes/${routeId}/stops`);
      const stops = response.data.data || response.data;
      
      const features = stops.map((stop: Stop) => ({
        type: 'Feature',
        geometry: stop.geometry,
        properties: {
          id: stop.id,
          name: stop.name,
          code: stop.code,
          isTerminus: stop.isTerminus,
        },
      }));

      const source = map.value?.getSource('stops') as maplibregl.GeoJSONSource;
      if (source) {
        source.setData({ type: 'FeatureCollection', features });
      }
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

  // Geolocation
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

  // Watch for vehicle position updates
  watch(vehiclePositions, () => {
    updateVehiclesSource();
  }, { deep: true });

  return {
    // State
    map,
    mapContainer,
    isInitialized,
    isLoading,
    lines,
    selectedLine,
    selectedRoute,
    vehicles,
    vehiclePositions,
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
    // Computed
    activeVehicles,
    lineGeoJSON,
    // Actions
    initialize,
    loadLines,
    selectLine,
    loadVehicles,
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