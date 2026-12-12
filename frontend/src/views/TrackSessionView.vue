<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { sharingApi, linesApi } from '@/services/api';
import { useSocket } from '@/composables/useSocket';
import { useSharingStore } from '@/stores/sharing';
import BottomNav from '@/components/layout/BottomNav.vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { SharingSession, SharedPosition } from '@/types/api';

const route = useRoute();
const router = useRouter();
const sharingStore = useSharingStore();
const { socket, connect, on, off, isConnected } = useSocket();

// State
const session = ref<SharingSession | null>(null);
const activeLines = ref<any[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const userLocation = ref<GeolocationPosition | null>(null);
const userLocationError = ref<string | null>(null);
const trafficFactor = ref<1 | 1.5 | 2>(1.5);
const routeStops = ref<any[]>([]);
const nearestStopToBus = ref<{ code: string; name: string } | null>(null);
const nearestStopToUser = ref<{ code: string; name: string } | null>(null);

// Map state
const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const busMarkers = ref<Map<string, maplibregl.Marker>>(new Map());
const userMarker = ref<maplibregl.Marker | null>(null);

// Watch ID for geolocation
let watchId: number | null = null;

// Session token from route
const sessionToken = computed(() => route.params.token as string);
const isAggregatedMode = computed(() => !sessionToken.value);

// Load individual session data
async function loadSession() {
  if (!sessionToken.value) return;

  loading.value = true;
  error.value = null;

  try {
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

// Load active lines aggregated (tracking map without specific token)
async function loadActiveLines() {
  loading.value = true;
  error.value = null;

  try {
    const response = await sharingApi.getActiveSessionsByLine();
    const data = response.data.data || response.data;
    activeLines.value = data;
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Impossible de charger les bus actifs';
    console.error('Failed to load active lines:', err);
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
    center: [-4.006, 5.348],
    zoom: 13,
  });

  mapInstance.value.addControl(new maplibregl.NavigationControl(), 'top-right');
  mapInstance.value.resize();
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
  if (!mapInstance.value) return;

  // Clear existing bus markers
  busMarkers.value.forEach((m) => m.remove());
  busMarkers.value.clear();

  if (isAggregatedMode.value) {
    // One marker per active line
    activeLines.value.forEach((line) => {
      if (line.latitude && line.longitude) {
        const m = createMarker(
          { latitude: line.latitude, longitude: line.longitude },
          '#FF6B35',
          'directions_bus',
          `Ligne ${line.line?.code || line.lineId} ${line.direction === 'retour' ? 'Retour' : 'Aller'}`
        );
        m.setLngLat([line.longitude, line.latitude]);
        const popupContent = `
          <div style="min-width: 160px;">
            <strong>Ligne ${line.line?.code || line.lineId}</strong><br>
            ${line.line?.name || ''} · ${line.direction === 'retour' ? 'Retour' : 'Aller'}<br>
            ${line.activePassengers} passager(s) actif(s)<br>
            <span style="font-size: 12px; color: #666;">${line.lastPositionAt ? new Date(line.lastPositionAt).toLocaleTimeString('fr-FR') : '--'}</span>
          </div>
        `;
        m.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupContent));
        m.addTo(mapInstance.value);
        busMarkers.value.set(line.lineId, m);
      }
    });
  } else {
    // Single session marker
    if (session.value) {
      const busPosition = getBusPosition();
      if (busPosition) {
        const m = createMarker(
          busPosition,
          '#FF6B35',
          'directions_bus',
          `Bus ${session.value.vehicle?.plateNumber || 'N/A'}`
        );
        m.setLngLat([busPosition.longitude, busPosition.latitude]);
        const popupContent = `
          <div style="min-width: 160px;">
            <strong>Bus ${session.value.vehicle?.plateNumber || 'N/A'}</strong><br>
            Ligne: ${session.value.line?.code || 'N/A'}<br>
            Statut: ${session.value.status}
          </div>
        `;
        m.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupContent));
        m.addTo(mapInstance.value);
        busMarkers.value.set('session', m);
      }
    }
  }

  // User marker
  if (userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  }
  if (userLocation.value) {
    const m = createMarker(
      { latitude: userLocation.value.coords.latitude, longitude: userLocation.value.coords.longitude },
      '#123C43',
      'my_location',
      'Ma position'
    );
    m.setLngLat([userLocation.value.coords.longitude, userLocation.value.coords.latitude]);
    m.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML('<div style="min-width: 120px;"><strong>Ma position</strong><br>Précision: ' + (userLocation.value.coords.accuracy ? userLocation.value.coords.accuracy.toFixed(0) + 'm' : 'N/A') + '</div>'));
    m.addTo(mapInstance.value);
    userMarker.value = m;
  }

  // Fit bounds to show all markers
  fitToPositions();
}

// Get bus position from session (individual mode)
function getBusPosition(): { latitude: number; longitude: number; speed?: number } | null {
  if (!session.value) return null;

  if (session.value.positions && session.value.positions.length > 0) {
    const lastPos = session.value.positions[0];
    return {
      latitude: lastPos.latitude,
      longitude: lastPos.longitude,
      speed: lastPos.speed,
    };
  }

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

// Distance between bus and user in meters (individual mode)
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

// Estimated time of arrival in minutes (individual mode)
const busEtaMinutes = computed(() => {
  if (!busToUserDistance.value) return null;
  const busPos = getBusPosition();
  const speedKmh = busPos?.speed ?? 25;
  if (!speedKmh || speedKmh <= 0) return null;
  const effectiveSpeedKmh = speedKmh / trafficFactor.value;
  const distanceKm = busToUserDistance.value / 1000;
  return (distanceKm / effectiveSpeedKmh) * 60;
});

// Distance and ETA for a specific line (aggregated mode)
function lineDistance(line: any): number | null {
  if (!userLocation.value || !line.latitude || !line.longitude) return null;
  return haversineDistance(
    userLocation.value.coords.latitude,
    userLocation.value.coords.longitude,
    line.latitude,
    line.longitude,
  );
}

function lineEtaMinutes(line: any): number | null {
  const dist = lineDistance(line);
  if (!dist) return null;
  const speedKmh = 25;
  const effectiveSpeedKmh = speedKmh / trafficFactor.value;
  const distanceKm = dist / 1000;
  return (distanceKm / effectiveSpeedKmh) * 60;
}

// Fit map to show all positions
function fitToPositions() {
  if (!mapInstance.value) return;

  const bounds = new maplibregl.LngLatBounds();

  if (isAggregatedMode.value) {
    activeLines.value.forEach((line) => {
      if (line.latitude && line.longitude) {
        bounds.extend([line.longitude, line.latitude]);
      }
    });
  } else {
    const busPos = getBusPosition();
    if (busPos) {
      bounds.extend([busPos.longitude, busPos.latitude]);
    }
  }

  if (userLocation.value) {
    bounds.extend([
      userLocation.value.coords.longitude,
      userLocation.value.coords.latitude,
    ]);
  }

  if (!bounds.isEmpty()) {
    mapInstance.value.fitBounds(bounds, { padding: 50, duration: 1000 });
  }
}

// Load route stops for current session (individual mode)
async function loadRouteStops() {
  if (!session.value?.lineId) return;
  try {
    const direction = session.value.direction === 'retour' ? 'retour' : 'aller';
    const response = await linesApi.getRoute(session.value.lineId, direction);
    const route = response.data.data || response.data;
    routeStops.value = route?.stops || [];
    updateNearestStops();
  } catch (err) {
    console.warn('Failed to load route stops:', err);
    routeStops.value = [];
  }
}

// Find the nearest stop to a given position
function findNearestStop(lat: number, lng: number): { code: string; name: string } | null {
  if (!routeStops.value.length) return null;
  let best: { code: string; name: string } | null = null;
  let bestDist = Infinity;
  for (const stop of routeStops.value) {
    // Stop geometry may be in different formats; latitude/longitude preferred
    const sLat = stop.latitude ?? stop.geometry?.coordinates?.[1];
    const sLng = stop.longitude ?? stop.geometry?.coordinates?.[0];
    if (typeof sLat !== 'number' || typeof sLng !== 'number') continue;
    const d = haversineDistance(lat, lng, sLat, sLng);
    if (d < bestDist) {
      bestDist = d;
      best = { code: stop.code, name: stop.name };
    }
  }
  return best;
}

function updateNearestStops() {
  const busPos = getBusPosition();
  if (busPos) {
    nearestStopToBus.value = findNearestStop(busPos.latitude, busPos.longitude);
  }
  if (userLocation.value) {
    nearestStopToUser.value = findNearestStop(
      userLocation.value.coords.latitude,
      userLocation.value.coords.longitude,
    );
  }
}
function updateBusPosition(position: { latitude: number; longitude: number; speed?: number; heading?: number }) {
  if (!session.value) return;

  if (session.value.positions && session.value.positions.length > 0) {
    session.value.positions[0] = {
      ...session.value.positions[0],
      latitude: position.latitude,
      longitude: position.longitude,
      speed: position.speed,
      heading: position.heading,
      timestamp: new Date().toISOString(),
    };
  } else {
    session.value.lastLatitude = position.latitude;
    session.value.lastLongitude = position.longitude;
  }

  updateMarkers();
  updateNearestStops();
}

// Setup WebSocket listeners
function setupWebSocketListeners() {
  if (!session.value) return;

  const lineId = session.value.lineId;
  if (lineId) {
    on('bus.position.updated', (data: any) => {
      if (data.lineId === lineId && data.vehicleId === session.value?.vehicleId) {
        updateBusPosition({
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
        });
      }
    });
  }

  on('sharing.session.stopped', (data: any) => {
    if (data.sessionId === session.value?.id || data.id === session.value?.id) {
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
      updateNearestStops();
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
      updateNearestStops();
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

// --- Maquette suivi bus : fiabilité, âge, résumé ---
// Entrée agrégée (ligne + direction) correspondant à la session individuelle
const matchedAgg = computed(() => {
  if (!session.value) return null;
  return (
    activeLines.value.find(
      (l) => l.lineId === session.value?.lineId && l.direction === session.value?.direction
    ) || null
  );
});

const lastUpdateDate = computed<Date | null>(() => {
  const raw =
    matchedAgg.value?.lastPositionAt ||
    session.value?.lastPositionAt ||
    session.value?.positions?.[0]?.timestamp;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
});

const ageMinutesLocal = computed<number | null>(() => {
  if (matchedAgg.value?.ageMinutes != null) return matchedAgg.value.ageMinutes;
  if (!lastUpdateDate.value) return null;
  return (Date.now() - lastUpdateDate.value.getTime()) / 60000;
});

// Fraîcheur locale (mêmes seuils que le backend : récent < 5 min, ancien 5-15, expiré > 15)
const freshnessLocal = computed<string>(() => {
  if (matchedAgg.value?.freshness) return matchedAgg.value.freshness;
  const mins = ageMinutesLocal.value;
  if (mins === null || !Number.isFinite(mins)) return '';
  if (mins < 5) return 'recent';
  if (mins <= 15) return 'old';
  return 'expired';
});

const isRecoupe = computed(() => matchedAgg.value?.reliability === 'recoupe');

function formatAgeText(mins: number | null): string {
  if (mins === null || !Number.isFinite(mins)) return '';
  if (mins < 1) return "à l'instant";
  return `il y a ${Math.round(mins)} min`;
}

const agePillLabel = computed(() => formatAgeText(ageMinutesLocal.value));

const lastUpdateLabel = computed(() => {
  if (!lastUpdateDate.value) return '--';
  const hhmm = lastUpdateDate.value.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const age = formatAgeText(ageMinutesLocal.value);
  return age ? `${hhmm} (${age.replace('il y a ', '')})` : hhmm;
});

const reliabilityLabel = computed(() => {
  if (isRecoupe.value) return `Recoupé (${matchedAgg.value?.activePassengers ?? 2} avis)`;
  switch (freshnessLocal.value) {
    case 'recent':
      return 'Récent';
    case 'old':
      return 'Ancien';
    case 'expired':
      return 'Expiré';
    default:
      return 'À vérifier';
  }
});

const terminusName = computed(() => routeStops.value[routeStops.value.length - 1]?.name || '');

const busStopIndex = computed(() =>
  nearestStopToBus.value
    ? routeStops.value.findIndex((s) => s.code === nearestStopToBus.value?.code)
    : -1
);

const userStopIndex = computed(() =>
  nearestStopToUser.value
    ? routeStops.value.findIndex((s) => s.code === nearestStopToUser.value?.code)
    : -1
);

// Nombre d'arrêts restant entre le bus et l'arrêt de l'utilisateur (sens du parcours)
const stopsAway = computed(() => {
  if (busStopIndex.value < 0 || userStopIndex.value < 0) return null;
  const diff = userStopIndex.value - busStopIndex.value;
  return diff > 0 ? diff : null;
});

const approachLabel = computed(() => {
  if (busStopIndex.value >= 0 && userStopIndex.value > busStopIndex.value) {
    return `En approche vers ${nearestStopToUser.value?.name}`;
  }
  if (terminusName.value) return `Vers ${terminusName.value}`;
  return session.value?.direction === 'retour' ? 'Direction retour' : 'Direction aller';
});

function stopLabel(stop: { code: string }, idx: number): string {
  if (idx === routeStops.value.length - 1) return 'Terminus';
  if (nearestStopToBus.value?.code === stop.code) return 'Bus ici';
  if (nearestStopToUser.value?.code === stop.code) return 'Votre arrêt';
  if (busStopIndex.value >= 0 && idx < busStopIndex.value) return 'Passé';
  if (idx === 0) return 'Départ';
  return '';
}

// Back to the line detail (mockup header), fallback to line tracking list
function goBackToLine() {
  if (session.value?.lineId) {
    router.push(`/line/${session.value.lineId}`);
  } else {
    goBack();
  }
}

// Mockup refresh button: reload session / active lines and route stops
async function refreshStatus() {
  if (sessionToken.value) {
    await loadSession();
    await loadRouteStops();
  }
  await loadActiveLines();
  updateMarkers();
  updateNearestStops();
}

// CTA « Je suis monté dans ce bus » : confirmation pré-remplie ligne+direction,
// l'utilisateur saisit seulement son arrêt de descente et son consentement.
const showBoardConfirm = ref(false);
const boardDestinationType = ref<'terminus' | 'stop'>('terminus');
const boardAlightingStop = ref<{ code: string; name: string } | null>(null);
const boardStopSearch = ref('');
const boardConsentGiven = ref(false);
const boardSubmitting = ref(false);
const boardError = ref<string | null>(null);
// Déjà en partage sur cet appareil : pas de seconde session, accès direct à la mienne
const alreadySharingNotice = ref(false);

function goMySession() {
  const token = sharingStore.currentSession?.sessionToken;
  if (token) {
    router.push({ name: 'share-session', params: { token } });
  }
}

const filteredBoardStops = computed(() => {
  const q = boardStopSearch.value.trim().toLowerCase();
  if (!q) return routeStops.value;
  return routeStops.value.filter((s) => s.name.toLowerCase().includes(q));
});

const canConfirmBoard = computed(
  () => boardConsentGiven.value && (boardDestinationType.value === 'terminus' || !!boardAlightingStop.value)
);

function onBoardConsentChange() {
  if (!boardConsentGiven.value) {
    try {
      localStorage.removeItem('mt-consent-given');
    } catch {
      // storage unavailable
    }
  }
}

function goShare() {
  // Un partage est déjà actif sur cet appareil : ne pas en démarrer un second
  if (sharingStore.hasActiveShare && sharingStore.currentSession) {
    alreadySharingNotice.value = true;
    return;
  }
  boardDestinationType.value = 'terminus';
  boardAlightingStop.value = null;
  boardStopSearch.value = '';
  // Consentement mémorisé localement : ne pas le redemander à chaque fois
  try {
    boardConsentGiven.value = localStorage.getItem('mt-consent-given') === '1';
  } catch {
    boardConsentGiven.value = false;
  }
  boardError.value = null;
  showBoardConfirm.value = true;
}

function closeBoardConfirm() {
  showBoardConfirm.value = false;
}

function selectBoardStop(stop: { code: string; name: string }) {
  boardAlightingStop.value = stop;
  boardStopSearch.value = stop.name;
}

async function confirmBoardSharing() {
  if (!canConfirmBoard.value || !session.value || boardSubmitting.value) return;
  // Garde anti-doublon (session démarrée entre-temps, ex. autre onglet)
  if (sharingStore.hasActiveShare && sharingStore.currentSession) {
    showBoardConfirm.value = false;
    alreadySharingNotice.value = true;
    return;
  }
  boardSubmitting.value = true;
  boardError.value = null;
  try {
    const created = await sharingStore.startSession({
      lineId: session.value.lineId,
      vehicleId: undefined,
      routeId: session.value.routeId,
      direction: session.value.direction,
      contributorName: undefined,
      destinationType: boardDestinationType.value,
      alightingStopId: boardDestinationType.value === 'stop' ? boardAlightingStop.value?.code : undefined,
      alightingStopName: boardDestinationType.value === 'stop' ? boardAlightingStop.value?.name : undefined,
    });
    showBoardConfirm.value = false;
    router.push({ name: 'share-session', params: { token: created.sessionToken } });
  } catch (err) {
    console.error('Failed to start sharing from tracked bus:', err);
    boardError.value = "Erreur lors du démarrage du partage. Vérifiez votre connexion et réessayez.";
  } finally {
    boardSubmitting.value = false;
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
  connect('');

  if (sessionToken.value) {
    await loadSession();
    await loadRouteStops();
    await loadActiveLines();
  } else {
    await loadActiveLines();
  }

  if (mapRef.value && !mapInstance.value) {
    initializeMap();
  }
  updateMarkers();

  startLocationWatch();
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

watch(() => sessionToken.value, async (newToken) => {
  if (newToken) {
    await loadSession();
    await loadRouteStops();
    await loadActiveLines();
  } else {
    await loadActiveLines();
  }
  if (mapRef.value && !mapInstance.value) {
    initializeMap();
  }
  updateMarkers();
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm min-w-0">
        <button @click="!isAggregatedMode && session ? goBackToLine() : goBack()" :aria-label="!isAggregatedMode && session ? 'Retour à la fiche de la ligne' : 'Retour aux sessions'" class="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        </button>
        <div v-if="!isAggregatedMode && session" class="flex items-center gap-gutter-sm min-w-0">
          <span role="status" class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-secondary text-on-secondary font-mono text-mono-md tabular-nums">
            {{ session.line?.code || 'L?' }}
          </span>
          <div class="flex flex-col min-w-0">
            <h1 class="font-headline text-headline-md text-on-primary leading-tight truncate">Ligne {{ session.line?.code || '' }}</h1>
            <span class="font-label text-label-sm text-on-primary/80 truncate">{{ terminusName ? `Vers ${terminusName}` : (session.direction === 'retour' ? 'Direction retour' : 'Direction aller') }}</span>
          </div>
        </div>
        <div v-else class="flex flex-col">
          <h1 class="font-headline text-headline-md text-on-primary leading-tight">{{ isAggregatedMode ? 'Bus en direct' : 'Suivi en direct' }}</h1>
          <span class="font-label text-label-sm text-on-primary/80">{{ isAggregatedMode ? 'Position des bus SOTRA' : 'Position du bus' }}</span>
        </div>
      </div>
      <button type="button" @click="refreshStatus" aria-label="Actualiser la position du bus" class="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">refresh</span>
      </button>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin py-gutter-md overflow-y-auto">
      <!-- Loading state -->
      <div v-if="loading" class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
        <span class="material-symbols-outlined text-[48px] text-primary animate-spin" aria-hidden="true">sync</span>
        <p class="font-body text-body-md text-on-surface/80 mt-gutter-sm">Chargement...</p>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
        <span class="material-symbols-outlined text-[48px] text-error" aria-hidden="true">error</span>
        <p class="font-body text-body-md text-error mt-gutter-sm">{{ error }}</p>
        <button @click="goBack" class="mt-gutter-lg bg-secondary text-on-secondary px-gutter-lg py-gutter-sm rounded">
          Retour
        </button>
      </div>

      <!-- Map (carte du parcours, badges fiabilité/âge en mode individuel) -->
      <section aria-label="Position du bus sur le parcours" class="relative w-full rounded-lg border border-outline/20 bg-surface overflow-hidden shadow-sm">
        <div v-if="!isAggregatedMode && session" class="absolute top-gutter-sm left-gutter-sm right-gutter-sm z-10 flex items-center justify-between gap-gutter-sm pointer-events-none">
          <span v-if="isRecoupe" role="status" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-success text-on-success font-label shadow-sm">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
            <span class="font-label text-label-sm">Recoupé · {{ matchedAgg?.activePassengers ?? 2 }} voyageurs</span>
          </span>
          <span v-else-if="freshnessLocal === 'recent'" role="status" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-success text-on-success font-label shadow-sm">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
            <span class="font-label text-label-sm">Récent</span>
          </span>
          <span v-else-if="freshnessLocal === 'old'" role="status" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-warning text-on-warning font-label shadow-sm">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">history</span>
            <span class="font-label text-label-sm">Ancien</span>
          </span>
          <span v-else-if="freshnessLocal === 'expired'" role="status" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-background text-on-background font-label border border-outline/20 shadow-sm">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
            <span class="font-label text-label-sm">Expiré</span>
          </span>
          <span v-else role="status" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-background text-on-background font-label border border-outline/20 shadow-sm">
            <span class="font-label text-label-sm">À vérifier</span>
          </span>
          <span v-if="agePillLabel" class="pointer-events-auto inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface text-primary border border-outline/15 shadow-sm">
            <span class="font-mono text-mono-sm tabular-nums">{{ agePillLabel }}</span>
          </span>
        </div>
        <div ref="mapRef" class="relative w-full h-[200px] bg-background"></div>
      </section>

      <!-- Location error -->
      <div v-if="userLocationError" class="bg-warning/10 text-warning text-body-sm px-gutter-md py-gutter-sm rounded border border-warning/30">
        <span class="material-symbols-outlined text-[16px] mr-1" aria-hidden="true">error</span>
        {{ userLocationError }}
      </div>

      <!-- Individual session -->
      <div v-if="!loading && !error && !isAggregatedMode && session" class="flex flex-col gap-gutter-md">
        <!-- Résumé approche & fiabilité -->
        <article class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div class="flex items-start justify-between gap-gutter-sm">
            <div class="flex flex-col gap-0.5 min-w-0">
              <span class="font-label text-label-sm text-primary uppercase">Position actuelle</span>
              <h2 class="font-title text-title-md text-on-surface truncate">{{ nearestStopToBus ? `Près de ${nearestStopToBus.name}` : `${session.line?.code || ''} - ${session.line?.name || 'Ligne SOTRA'}` }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">{{ approachLabel }}</p>
            </div>
            <span v-if="stopsAway !== null" class="inline-flex items-center justify-center px-gutter-sm py-1 rounded bg-background text-primary border border-outline/15 shrink-0">
              <span class="font-mono text-mono-md tabular-nums">{{ stopsAway }} arrêt{{ stopsAway > 1 ? 's' : '' }}</span>
            </span>
          </div>

          <div class="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline/10">
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/70">Dernière mise à jour</span>
              <span class="font-mono text-mono-md text-primary tabular-nums">{{ lastUpdateLabel }}</span>
            </div>
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/75">Fiabilité</span>
              <span class="font-label text-label-sm text-primary">{{ reliabilityLabel }}</span>
            </div>
          </div>

          <!-- Distance & ETA -->
          <div v-if="userLocation && busToUserDistance !== null" class="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline/10">
            <div class="grid grid-cols-2 gap-gutter-sm">
              <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
                <span class="font-label text-label-sm text-on-surface/70">Distance</span>
                <span class="font-mono text-mono-md text-primary tabular-nums">{{ (busToUserDistance / 1000).toFixed(1) }} km</span>
              </div>
              <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
                <span class="font-label text-label-sm text-on-surface/70">Arrivée estimée</span>
                <span class="font-mono text-mono-md text-primary tabular-nums">{{ busEtaMinutes !== null ? Math.round(busEtaMinutes) : '--' }} min</span>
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
        </article>

        <!-- Avancée vers votre arrêt -->
        <section v-if="routeStops.length > 0" aria-labelledby="progression-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-sm shadow-sm">
          <h3 id="progression-heading" class="font-title text-title-md text-primary">Avancée vers votre arrêt</h3>
          <ol class="flex flex-col gap-gutter-xs border-l-2 border-primary/25 ml-gutter-sm pl-gutter-md">
            <li v-for="(stop, idx) in routeStops" :key="stop.code"
                class="relative flex items-center justify-between gap-gutter-sm py-gutter-xs"
                :class="{
                  'bg-background rounded px-gutter-sm -ml-gutter-sm border border-secondary': nearestStopToUser?.code === stop.code && nearestStopToBus?.code !== stop.code,
                  'bg-background rounded px-gutter-sm -ml-gutter-sm': nearestStopToBus?.code === stop.code,
                }">
              <span class="absolute rounded-full border-2 border-surface" aria-hidden="true"
                    :class="{
                      'bg-success -left-[13px] w-3.5 h-3.5': nearestStopToBus?.code === stop.code,
                      'bg-secondary -left-[13px] w-3.5 h-3.5': nearestStopToUser?.code === stop.code && nearestStopToBus?.code !== stop.code,
                      'bg-primary -left-[21px] w-3 h-3': nearestStopToBus?.code !== stop.code && nearestStopToUser?.code !== stop.code && (idx === 0 || idx === routeStops.length - 1),
                      'bg-primary/40 -left-[21px] w-3 h-3': nearestStopToBus?.code !== stop.code && nearestStopToUser?.code !== stop.code && idx !== 0 && idx !== routeStops.length - 1,
                    }"></span>
              <span :class="nearestStopToBus?.code === stop.code || nearestStopToUser?.code === stop.code ? 'font-body text-body-md text-primary' : 'font-body text-body-sm text-on-surface/75'">
                {{ stop.name }}
              </span>
              <span class="font-label text-label-sm"
                    :class="nearestStopToBus?.code === stop.code || nearestStopToUser?.code === stop.code ? 'text-primary' : 'text-on-surface/75'">
                {{ stopLabel(stop, idx) }}
              </span>
            </li>
          </ol>
        </section>

        <!-- Déjà en partage sur cet appareil -->
        <div v-if="alreadySharingNotice && sharingStore.hasActiveShare && sharingStore.currentSession" role="status" class="bg-primary text-on-primary rounded-lg border border-on-primary/20 p-gutter-md flex items-center justify-between gap-gutter-sm shadow-sm">
          <p class="font-body text-body-sm text-pretty">
            Vous partagez déjà votre position (Ligne {{ sharingStore.currentSession.line?.code || '?' }} · {{ sharingStore.currentSession.direction === 'retour' ? 'Retour' : 'Aller' }}).
          </p>
          <button type="button" @click="goMySession" class="inline-flex items-center justify-center gap-1 px-gutter-md min-h-[40px] rounded-md bg-secondary text-on-secondary font-label shrink-0 hover:opacity-90 transition-opacity">
            <span>Mon partage</span>
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-gutter-sm">
          <button type="button" @click="goShare" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">directions_bus</span>
            <span class="font-label text-label-lg">Je suis monté dans ce bus</span>
          </button>
        </div>
      </div>

      <!-- Aggregated lines -->
      <div v-if="!loading && !error && isAggregatedMode && activeLines.length > 0" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h3 class="font-title text-title-md text-on-surface">Bus actifs</h3>
        <div class="flex flex-col gap-gutter-sm">
          <div v-for="line in activeLines" :key="line.lineId" class="bg-background text-on-surface rounded p-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-surface/30 transition-colors">
            <div class="flex flex-col min-w-0">
              <h4 class="font-title text-title-sm text-on-surface truncate">Ligne {{ line.line?.code || line.lineId }}</h4>
              <p class="font-body text-body-xs text-on-surface/70 truncate">{{ line.line?.name || '' }} · {{ line.direction === 'retour' ? 'Retour' : 'Aller' }}</p>
              <p class="font-label text-label-xs text-on-surface/50">{{ line.activePassengers }} passager(s) actif(s)</p>
            </div>
            <div class="flex flex-col items-end gap-xs">
              <!-- Fiabilité -->
              <span v-if="line.reliability === 'recoupe'" class="inline-flex items-center gap-1 px-gutter-xs py-1 rounded-full bg-success text-on-success font-mono text-mono-sm">
                <span class="material-symbols-outlined text-[10px]" aria-hidden="true">verified</span>
                <span>Recoupé</span>
              </span>
              <!-- Fraîcheur -->
              <span v-if="line.freshness === 'recent'" class="inline-flex items-center gap-1 px-gutter-xs py-1 rounded-full bg-success text-on-success font-mono text-mono-sm">
                <span class="material-symbols-outlined text-[10px]" aria-hidden="true">schedule</span>
                <span>Récent</span>
              </span>
              <span v-else-if="line.freshness === 'old'" class="inline-flex items-center gap-1 px-gutter-xs py-1 rounded-full bg-warning text-on-warning font-mono text-mono-sm">
                <span class="material-symbols-outlined text-[10px]" aria-hidden="true">history</span>
                <span>Ancien</span>
              </span>
              <span v-else-if="line.freshness === 'expired'" class="inline-flex items-center gap-1 px-gutter-xs py-1 rounded-full bg-background text-on-background font-mono text-mono-sm border border-outline/20">
                <span class="material-symbols-outlined text-[10px]" aria-hidden="true">error</span>
                <span>Expiré</span>
              </span>
              <!-- Distance & ETA -->
              <div v-if="userLocation && line.latitude && line.longitude" class="flex flex-col items-end">
                <p class="font-title text-title-sm text-on-surface tabular-nums">{{ (lineDistance(line) / 1000).toFixed(1) }} km</p>
                <p class="font-label text-label-xs text-on-surface/50">ETA {{ Math.round(lineEtaMinutes(line) || 0) }} min</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty aggregated -->
      <div v-if="!loading && !error && isAggregatedMode && activeLines.length === 0" class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
        <span class="material-symbols-outlined text-[48px] text-on-surface/40" aria-hidden="true">directions_bus</span>
        <p class="font-body text-body-md text-on-surface/60 mt-gutter-sm">Aucun bus en partage actuellement</p>
      </div>

    </main>

    <!-- Bottom Navigation -->
    <BottomNav />

    <!-- Confirmation « Je suis monté dans ce bus » : ligne+direction pré-remplies,
         il ne reste que l'arrêt de descente et le consentement à saisir -->
    <div v-if="showBoardConfirm && session" class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-page-margin" role="dialog" aria-modal="true" aria-labelledby="board-confirm-title">
      <div class="w-full max-w-[390px] bg-surface text-on-surface rounded-lg border border-outline/15 shadow-lg p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm min-w-0">
            <span class="inline-flex items-center justify-center w-10 h-10 rounded bg-secondary text-on-secondary shrink-0" aria-hidden="true">
              <span class="material-symbols-outlined text-[20px]">directions_bus</span>
            </span>
            <div class="flex flex-col min-w-0">
              <h2 id="board-confirm-title" class="font-title text-title-md text-on-surface">Je suis monté dans ce bus</h2>
              <p class="font-body text-body-sm text-on-surface/80 truncate">
                Ligne {{ session.line?.code || '' }} · {{ session.direction === 'retour' ? 'Retour' : 'Aller' }}<span v-if="terminusName"> · vers {{ terminusName }}</span>
              </p>
            </div>
          </div>
          <button type="button" @click="closeBoardConfirm" aria-label="Fermer" class="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded border border-outline/20 text-primary hover:bg-background transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
          </button>
        </div>

        <!-- Votre arrêt de descente -->
        <div class="flex flex-col gap-gutter-sm">
          <span class="font-label text-label-sm text-primary uppercase">Votre arrêt de descente</span>
          <div class="grid grid-cols-2 gap-gutter-sm" role="radiogroup" aria-label="Type de destination">
            <button type="button" role="radio" :aria-checked="boardDestinationType === 'terminus'" @click="boardDestinationType = 'terminus'" class="min-h-[44px] px-gutter-sm rounded border font-label text-label-sm flex items-center justify-center gap-1.5 transition-colors" :class="boardDestinationType === 'terminus' ? 'bg-primary text-on-primary border-primary' : 'bg-background text-on-surface border-outline/25 hover:border-secondary'">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">flag</span>
              <span>{{ terminusName ? `Terminus · ${terminusName}` : 'Terminus' }}</span>
            </button>
            <button type="button" role="radio" :aria-checked="boardDestinationType === 'stop'" @click="boardDestinationType = 'stop'" class="min-h-[44px] px-gutter-sm rounded border font-label text-label-sm flex items-center justify-center gap-1.5 transition-colors" :class="boardDestinationType === 'stop' ? 'bg-primary text-on-primary border-primary' : 'bg-background text-on-surface border-outline/25 hover:border-secondary'">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">person_pin_circle</span>
              <span>Mon arrêt précis</span>
            </button>
          </div>

          <div v-if="boardDestinationType === 'stop'" class="flex flex-col gap-gutter-xs">
            <div class="w-full flex items-center bg-surface text-on-surface rounded border border-outline/20 px-gutter-md min-h-[44px] gap-gutter-sm focus-within:border-secondary">
              <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">search</span>
              <input type="search" v-model="boardStopSearch" aria-label="Rechercher votre arrêt" placeholder="Rechercher un arrêt…" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
            </div>
            <p v-if="routeStops.length === 0" class="font-body text-body-sm text-on-surface/70">Arrêts indisponibles pour le moment — choisissez Terminus.</p>
            <ul v-else class="flex flex-col max-h-40 overflow-y-auto rounded border border-outline/15">
              <li v-for="stop in filteredBoardStops" :key="stop.code">
                <button type="button" @click="selectBoardStop(stop)" class="w-full text-left px-gutter-md py-gutter-sm font-body text-body-md flex items-center justify-between gap-gutter-sm transition-colors" :class="boardAlightingStop?.code === stop.code ? 'bg-background text-primary border border-secondary' : 'text-on-surface hover:bg-background'">
                  <span>{{ stop.name }}</span>
                  <span v-if="boardAlightingStop?.code === stop.code" class="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">check</span>
                </button>
              </li>
              <li v-if="filteredBoardStops.length === 0" class="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface/70">Aucun arrêt ne correspond à « {{ boardStopSearch }} ».</li>
            </ul>
            <p v-if="boardAlightingStop" class="font-body text-body-sm text-primary">Votre arrêt : {{ boardAlightingStop.name }}</p>
          </div>
        </div>

        <!-- Consentement explicite -->
        <label class="flex items-start gap-gutter-sm cursor-pointer">
          <input type="checkbox" v-model="boardConsentGiven" @change="onBoardConsentChange" class="mt-0.5 w-5 h-5 shrink-0 accent-[#123C43]">
          <span class="font-body text-body-sm text-on-surface/85 text-pretty">
            J'accepte de partager ma position GPS dans ce bus. Ma position sera visible publiquement, sans compte.
          </span>
        </label>

        <div v-if="boardError" class="bg-danger/10 text-danger text-body-sm px-gutter-md py-gutter-sm rounded border border-danger/30">
          {{ boardError }}
        </div>

        <div class="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline/10">
          <button type="button" @click="confirmBoardSharing" :disabled="!canConfirmBoard || boardSubmitting" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change disabled:opacity-40 disabled:pointer-events-none">
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
            <span class="font-label text-label-lg">{{ boardSubmitting ? 'Démarrage…' : 'Partager ma position' }}</span>
          </button>
          <button type="button" @click="closeBoardConfirm" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface text-primary border border-outline/25 font-label hover:bg-background transition-colors">
            <span>Annuler</span>
          </button>
        </div>
      </div>
    </div>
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
