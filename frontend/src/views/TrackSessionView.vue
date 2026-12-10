<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { sharingApi } from '@/services/api';
import { useSocket } from '@/composables/useSocket';
import BottomNav from '@/components/layout/BottomNav.vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { SharingSession, SharedPosition } from '@/types/api';

const route = useRoute();
const router = useRouter();
const { socket, connect, on, off, isConnected } = useSocket();

// State
const session = ref<SharingSession | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const userLocation = ref<GeolocationPosition | null>(null);
const userLocationError = ref<string | null>(null);
const trafficFactor = ref<1 | 1.5 | 2>(1.5); // 1: fluide, 1.5: normal, 2: dense

// Map state
const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const busMarker = ref<maplibregl.Marker | null>(null);
const userMarker = ref<maplibregl.Marker | null>(null);

// Watch ID for geolocation
let watchId: number | null = null;

// Session token from route
const sessionToken = computed(() => route.params.token as string);

// Load session data
async function loadSession() {
  if (!sessionToken.value) return;
  
  loading.value = true;
  error.value = null;
  
  try {
    // Use getByToken instead of getById since we have the token
    const response = await sharingApi.getByToken(sessionToken.value);
    const data = response.data.data || response.data;
    session.value = data;
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Session introuvable';
    console.error('Failed to load session:', err);
  } finally {
    loading.value = false;
  }
}

// Initialize map
function initializeMap() {
  if (!mapRef.value || mapInstance.value) return;

  mapInstance.value = new maplibregl.Map({
    container: mapRef.value,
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
    center: [-4.006, 5.348], // Abidjan center
    zoom: 13,
  });

  mapInstance.value.addControl(new maplibregl.NavigationControl(), 'top-right');
  mapInstance.value.resize();

  if (session.value && userLocation.value) {
    fitToPositions();
  }
}

// Create marker for a position
function createMarker(position: { latitude: number; longitude: number }, color: string, icon: string, label: string) {
  const el = document.createElement('div');
  el.style.width = '32px';
  el.style.height = '32px';
  el.style.backgroundColor = color;
  el.style.borderRadius = '50%';
  el.style.border = '3px solid white';
  el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
  el.style.display = 'flex';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';
  el.style.cursor = 'pointer';
  
  const iconEl = document.createElement('span');
  iconEl.className = 'material-symbols-outlined';
  iconEl.style.fontSize = '16px';
  iconEl.style.color = 'white';
  iconEl.textContent = icon;
  el.appendChild(iconEl);
  
  el.title = label;
  
  return new maplibregl.Marker({ element: el, anchor: 'center' });
}

// Update markers on map
function updateMarkers() {
  if (!mapInstance.value || !session.value) return;

  // Remove existing markers
  if (busMarker.value) {
    busMarker.value.remove();
    busMarker.value = null;
  }
  if (userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  }

  // Get bus position (from last position or lastLatitude/lastLongitude)
  const busPosition = getBusPosition();
  if (busPosition) {
    busMarker.value = createMarker(
      busPosition,
      '#FF6B35', // Orange for bus
      'directions_bus',
      `Bus ${session.value.vehicle?.plateNumber || 'N/A'}`
    );
    busMarker.value.setLngLat([busPosition.longitude, busPosition.latitude]);
    
    // Add popup
    const popupContent = `
      <div style="min-width: 150px;">
        <strong>Bus ${session.value.vehicle?.plateNumber || 'N/A'}</strong><br>
        Ligne: ${session.value.line?.code || 'N/A'}<br>
        Statut: ${session.value.status}
      </div>
    `;
    busMarker.value.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupContent));
    busMarker.value.addTo(mapInstance.value);
  }

  // Get user position
  if (userLocation.value) {
    userMarker.value = createMarker(
      { 
        latitude: userLocation.value.coords.latitude, 
        longitude: userLocation.value.coords.longitude 
      },
      '#123C43', // Primary color for user
      'my_location',
      'Ma position'
    );
    userMarker.value.setLngLat([
      userLocation.value.coords.longitude,
      userLocation.value.coords.latitude
    ]);
    
    userMarker.value.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(
      '<div style="min-width: 120px;"><strong>Ma position</strong><br>Précision: ' + 
      (userLocation.value.coords.accuracy ? userLocation.value.coords.accuracy.toFixed(0) + 'm' : 'N/A') + '</div>'
    ));
    userMarker.value.addTo(mapInstance.value);
  }

  // Fit map to show both positions
  fitToPositions();
}

// Get bus position from session
function getBusPosition(): { latitude: number; longitude: number; speed?: number } | null {
  if (!session.value) return null;

  // Try positions array first
  if (session.value.positions && session.value.positions.length > 0) {
    const lastPos = session.value.positions[0];
    return {
      latitude: lastPos.latitude,
      longitude: lastPos.longitude,
      speed: lastPos.speed,
    };
  }

  // Fallback to lastLatitude/lastLongitude
  if (session.value.lastLatitude && session.value.lastLongitude) {
    return {
      latitude: session.value.lastLatitude,
      longitude: session.value.lastLongitude,
    };
  }

  return null;
}

// Haversine distance in meters
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Distance between bus and user in meters
const busToUserDistance = computed(() => {
  if (!userLocation.value) return null;
  const busPos = getBusPosition();
  if (!busPos) return null;
  return haversineDistance(
    userLocation.value.coords.latitude,
    userLocation.value.coords.longitude,
    busPos.latitude,
    busPos.longitude,
  );
});

// Estimated time of arrival in minutes
const busEtaMinutes = computed(() => {
  if (!busToUserDistance.value) return null;
  const busPos = getBusPosition();
  const speedKmh = busPos?.speed ?? 25; // default 25 km/h city speed
  if (!speedKmh || speedKmh <= 0) return null;
  // Effective speed reduced by traffic factor
  const effectiveSpeedKmh = speedKmh / trafficFactor.value;
  const distanceKm = busToUserDistance.value / 1000;
  return (distanceKm / effectiveSpeedKmh) * 60;
});

// Fit map to show both positions
function fitToPositions() {
  if (!mapInstance.value) return;
  
  const bounds = new maplibregl.LngLatBounds();
  
  // Add bus position
  const busPos = getBusPosition();
  if (busPos) {
    bounds.extend([busPos.longitude, busPos.latitude]);
  }
  
  // Add user position
  if (userLocation.value) {
    bounds.extend([
      userLocation.value.coords.longitude,
      userLocation.value.coords.latitude
    ]);
  }
  
  // If we have positions, fit bounds
  if (!bounds.isEmpty()) {
    mapInstance.value.fitBounds(bounds, { padding: 50, duration: 1000 });
  }
}

// Update bus position from WebSocket
function updateBusPosition(position: { latitude: number; longitude: number; speed?: number; heading?: number }) {
  if (!session.value) return;
  
  // Update session data
  if (session.value.positions && session.value.positions.length > 0) {
    session.value.positions[0] = {
      ...session.value.positions[0],
      latitude: position.latitude,
      longitude: position.longitude,
      speed: position.speed,
      heading: position.heading,
      timestamp: new Date().toISOString()
    };
  } else {
    session.value.lastLatitude = position.latitude;
    session.value.lastLongitude = position.longitude;
  }
  
  updateMarkers();
}

// Setup WebSocket listeners
function setupWebSocketListeners() {
  if (!session.value) return;
  
  // Listen for position updates on this session's line
  const lineId = session.value.lineId;
  if (lineId) {
    on('bus.position.updated', (data: any) => {
      if (data.lineId === lineId && data.vehicleId === session.value?.vehicleId) {
        updateBusPosition({
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading
        });
      }
    });
  }
  
  // Listen for session updates
  on('sharing.session.stopped', (data: any) => {
    if (data.sessionId === session.value?.id || data.id === session.value?.id) {
      // Session stopped, go back
      router.push('/line-tracking');
    }
  });
}

// Start watching user location
function startLocationWatch() {
  if (!navigator.geolocation) {
    userLocationError.value = 'Géolocalisation non supportée';
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation.value = position;
      userLocationError.value = null;
      updateMarkers();
    },
    (err) => {
      userLocationError.value = getLocationErrorMessage(err);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      userLocation.value = position;
      userLocationError.value = null;
      updateMarkers();
    },
    (err) => {
      userLocationError.value = getLocationErrorMessage(err);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
  );
}

// Stop watching user location
function stopLocationWatch() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
}

// Get location error message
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

// Go back
function goBack() {
  router.push('/line-tracking');
}

// Format date
function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '--';
  return new Date(dateStr).toLocaleString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

// Lifecycle
onMounted(async () => {
  // Connect to WebSocket (no token needed for public sessions)
  connect('');
  
  // Load session
  await loadSession();

  // Initialize map once loading is complete so dimensions are correct
  if (mapRef.value && !mapInstance.value) {
    initializeMap();
  }
  updateMarkers();
  
  // Start location watch
  startLocationWatch();
  
  // Setup WebSocket listeners
  setupWebSocketListeners();
});

onUnmounted(() => {
  stopLocationWatch();
  off('bus.position.updated');
  off('sharing.session.stopped');
  
  if (mapInstance.value) {
    mapInstance.value.remove();
    mapInstance.value = null;
  }
});

// Watch for route changes (if sessionToken changes)
watch(() => sessionToken.value, async (newToken) => {
  if (newToken) {
    await loadSession();
    if (mapRef.value && !mapInstance.value) {
      initializeMap();
    }
    updateMarkers();
  }
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <button @click="goBack" aria-label="Retour aux sessions" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <div class="flex flex-col">
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Suivi en direct</h1>
        <span class="font-label text-label-sm text-on-primary/80">Position du bus</span>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin py-gutter-md overflow-y-auto">
      <!-- Loading state -->
      <div v-if="loading" class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
        <span class="material-symbols-outlined text-[48px] text-primary animate-spin" aria-hidden="true">sync</span>
        <p class="font-body text-body-md text-on-surface/80 mt-gutter-sm">Chargement de la session...</p>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
        <span class="material-symbols-outlined text-[48px] text-error" aria-hidden="true">error</span>
        <p class="font-body text-body-md text-error mt-gutter-sm">{{ error }}</p>
        <button @click="goBack" class="mt-gutter-lg bg-secondary text-on-secondary px-gutter-lg py-gutter-sm rounded">
          Retour
        </button>
      </div>

      <!-- Session Info -->
      <div v-else-if="session" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div class="flex items-center gap-gutter-md">
          <span class="inline-flex items-center justify-center min-w-[48px] h-11 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">
            {{ session.vehicle?.plateNumber || 'N/A' }}
          </span>
          <div class="flex-1 min-w-0">
            <h2 class="font-title text-title-md text-on-surface">{{ session.line?.code }} - {{ session.line?.name }}</h2>
            <p class="font-body text-body-sm text-on-surface/80">Contribué par: {{ session.contributorName || 'Anonyme' }}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-gutter-md">
          <div class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Statut</p>
            <p class="font-title text-title-sm text-on-surface" :class="{
              'text-success': session.status === 'ACTIVE',
              'text-warning': session.status === 'SUSPECTED_END',
              'text-error': session.status === 'STOPPED'
            }">
              {{ session.status }}
            </p>
          </div>
          <div class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Début</p>
            <p class="font-title text-title-sm text-on-surface">{{ formatDate(session.startedAt) }}</p>
          </div>
          <div v-if="session.endedAt" class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Fin</p>
            <p class="font-title text-title-sm text-on-surface">{{ formatDate(session.endedAt) }}</p>
          </div>
          <div class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Positions</p>
            <p class="font-title text-title-sm text-on-surface">{{ session.totalPositions || 0 }}</p>
          </div>
        </div>

        <!-- WebSocket connection status -->
        <div class="flex items-center justify-center gap-gutter-sm pt-gutter-xs">
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="isConnected ? 'bg-success text-on-success' : 'bg-background text-on-background'">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ isConnected ? 'sensors' : 'sensors_off' }}</span>
            <span class="font-label text-label-sm">{{ isConnected ? 'Temps réel' : 'Hors ligne' }}</span>
          </span>
        </div>
      </div>

      <!-- Distance & ETA -->
      <div v-if="userLocation.value && busToUserDistance !== null" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h3 class="font-title text-title-md text-on-surface">Distance &amp; arrivée estimée</h3>
        <div class="grid grid-cols-2 gap-gutter-md">
          <div class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Distance</p>
            <p class="font-title text-title-sm text-on-surface tabular-nums">
              {{ (busToUserDistance / 1000).toFixed(1) }} km
            </p>
          </div>
          <div class="bg-background rounded p-gutter-sm">
            <p class="font-label text-label-xs text-on-surface/60 uppercase">Arrivée estimée</p>
            <p class="font-title text-title-sm text-on-surface tabular-nums">
              {{ busEtaMinutes !== null ? Math.round(busEtaMinutes) : '--' }} min
            </p>
          </div>
        </div>
        <div class="flex items-center gap-gutter-sm">
          <span class="font-label text-label-sm text-on-surface/80">Densité routière :</span>
          <select v-model="trafficFactor" class="bg-background text-on-surface rounded border border-outline/20 px-gutter-sm py-gutter-xs font-label text-label-sm focus:outline-none">
            <option :value="1">Fluide</option>
            <option :value="1.5">Normal</option>
            <option :value="2">Dense</option>
          </select>
        </div>
      </div>

      <!-- Map -->
      <div ref="mapRef" class="w-full bg-background rounded-lg border border-outline/20 shadow-sm h-[400px]"></div>

      <!-- Location error -->
      <div v-if="userLocationError" class="bg-warning/10 text-warning text-body-sm px-gutter-md py-gutter-sm rounded border border-warning/30">
        <span class="material-symbols-outlined text-[16px] mr-1" aria-hidden="true">error</span>
        {{ userLocationError }}
      </div>

      <!-- Instructions -->
      <div class="bg-surface/50 text-on-surface text-body-xs px-gutter-md py-gutter-sm rounded border border-outline/10">
        <p><strong>Légende :</strong></p>
        <p>🟠 = Bus (partage en cours) | 🔵 = Votre position</p>
      </div>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>

<style scoped>
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>
