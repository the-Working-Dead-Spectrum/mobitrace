<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMapStore } from '@/stores/map';
import { useSharingStore } from '@/stores/sharing';
import BottomNav from '@/components/layout/BottomNav.vue';
import { sharingApi } from '@/services/api';
import { useSocket } from '@/composables/useSocket';

const router = useRouter();
const mapStore = useMapStore();
const sharingStore = useSharingStore();
const { socket, connect, on, off } = useSocket();

const mapRef = ref<HTMLElement | null>(null);
const searchQuery = ref('');
const sharedSessions = ref<any[]>([]);
const sharedSessionsLoading = ref(false);
const sessionsRefreshInterval = ref<ReturnType<typeof setInterval> | null>(null);
const userMarker = ref<maplibregl.Marker | null>(null);
const sessionMarkers = ref<Map<string, maplibregl.Marker>>(new Map());
const showUserLocation = ref(true);

// Double intention (maquette Option B) : 'wait' = j'attends un bus, 'board' = je suis à bord
const intent = ref<'wait' | 'board'>('wait');

// Coach mark de première visite : explique les deux options au premier contact
const COACH_KEY = 'mt-intent-coach-seen';
const coachVisible = ref(false);

const intentHint = computed(() =>
  intent.value === 'wait'
    ? 'Vous voyez les bus localisés autour de vous.'
    : "Votre position aidera les voyageurs à l'arrêt."
);

function dismissCoach() {
  coachVisible.value = false;
  try {
    localStorage.setItem(COACH_KEY, '1');
  } catch {
    // storage unavailable
  }
}

// Bus localisés récemment, agrégés par ligne + direction (cartes « Localisés à proximité »)
const activeLines = ref<any[]>([]);

// Position de l'utilisateur (pour trier les bus les plus proches)
const userCoords = computed(() => {
  const loc = mapStore.userLocation;
  if (!loc) return null;
  return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
});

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

function busDistanceTo(entry: any): number {
  const u = userCoords.value;
  if (!u || typeof entry.latitude !== 'number' || typeof entry.longitude !== 'number') {
    return Number.POSITIVE_INFINITY;
  }
  return haversineDistance(u.latitude, u.longitude, entry.latitude, entry.longitude);
}

function distanceLabel(entry: any): string {
  const d = busDistanceTo(entry);
  if (!Number.isFinite(d)) return '';
  return d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
}

// --- Rayon d'affichage autour de l'utilisateur (carte d'accueil) ---
// Seules les sessions démarrées dans ce rayon sont affichées sur la carte.
const RADIUS_METERS = 10_000; // 10 km

function sessionPosition(session: any): { latitude: number; longitude: number } | null {
  const p = session.positions?.[0];
  if (p && typeof p.latitude === 'number' && typeof p.longitude === 'number') return p;
  if (typeof session.lastLatitude === 'number' && typeof session.lastLongitude === 'number') {
    return { latitude: session.lastLatitude, longitude: session.lastLongitude };
  }
  return null;
}

const sessionsInRadius = computed(() => {
  const u = userCoords.value;
  if (!u) return sharedSessions.value; // Position inconnue : tout afficher
  return sharedSessions.value.filter((s) => {
    const p = sessionPosition(s);
    return !!p && haversineDistance(u.latitude, u.longitude, p.latitude, p.longitude) <= RADIUS_METERS;
  });
});

// Les 2 bus les plus proches de l'utilisateur (rangée de cartes de la maquette Option B)
const nearbyBuses = computed(() => {
  const entries = [...activeLines.value];
  if (userCoords.value) {
    entries.sort((a, b) => busDistanceTo(a) - busDistanceTo(b));
  }
  return entries.slice(0, 2);
});

function switchIntent(mode: 'wait' | 'board') {
  intent.value = mode;
  if (coachVisible.value) dismissCoach();
}

function formatAge(entry: any): string {
  const mins =
    entry.ageMinutes ??
    (entry.lastPositionAt ? (Date.now() - new Date(entry.lastPositionAt).getTime()) / 60000 : null);
  if (mins === null || !Number.isFinite(mins)) return '';
  if (mins < 1) return "à l'instant";
  return `il y a ${Math.round(mins)} min`;
}

async function loadActiveLines(silent = false) {
  try {
    const response = await sharingApi.getActiveSessionsByLine();
    const data = response.data.data || response.data;
    activeLines.value = data || [];
  } catch (error) {
    console.warn('Failed to load active lines:', error);
    if (!silent) activeLines.value = [];
  }
}

async function loadActiveSessions(silent = false) {
  if (!silent) {
    sharedSessionsLoading.value = true;
  }
  try {
    const response = await sharingApi.getAllActive();
    const data = response.data.data || response.data;
    sharedSessions.value = data;
  } catch (error) {
    console.error('Failed to load active sessions:', error);
    sharedSessions.value = [];
  } finally {
    if (!silent) {
      sharedSessionsLoading.value = false;
    }
  }
}

// Auto-refresh sessions every 5 seconds (silent refresh)
function startSessionsRefresh() {
  sessionsRefreshInterval.value = setInterval(() => {
    loadActiveSessions(true); // silent = true: no loading indicator
    loadActiveLines(true);
  }, 5000);
}

function stopSessionsRefresh() {
  if (sessionsRefreshInterval.value) {
    clearInterval(sessionsRefreshInterval.value);
    sessionsRefreshInterval.value = null;
  }
}

onMounted(() => {
  // Coach mark première visite (une seule fois, persisté localement)
  try {
    if (localStorage.getItem(COACH_KEY) !== '1') {
      coachVisible.value = true;
      setTimeout(() => dismissCoach(), 10000);
    }
  } catch {
    // storage unavailable
  }

  if (mapRef.value) {
    mapStore.initialize(mapRef.value);
    mapStore.startLocationWatch();
  }
  
  // Connect to WebSocket for real-time updates (no token needed for public sessions)
  connect('');
  
  loadActiveSessions();
  loadActiveLines();
  
  // Listen for new sessions via WebSocket
  on('sharing.new_session', (newSession: any) => {
    // Add new session to the list if not already present
    if (!sharedSessions.value.some(s => s.id === newSession.id)) {
      sharedSessions.value = [newSession, ...sharedSessions.value];
    }
  });

  // Listen for stopped sessions via WebSocket
  on('sharing.session.stopped', (stoppedSession: any) => {
    // Remove stopped session from the list
    sharedSessions.value = sharedSessions.value.filter(
      s => s.id !== stoppedSession.id && s.id !== stoppedSession.sessionId
    );
  });
  
  // Start polling as fallback (only if WebSocket is not connected)
  // WebSocket will provide real-time updates, polling is a fallback
  startSessionsRefresh();
});

// Watch for user location changes : ma position + sessions dans le rayon + cercle
watch(() => mapStore.userLocation, (newLocation) => {
  if (newLocation && showUserLocation.value) {
    updateUserMarker();
  }
  updateSessionMarkers();
  updateRadiusCircle();
}, { immediate: true });

// Watch for active sessions changes
watch(() => sharedSessions.value, () => {
  updateSessionMarkers();
}, { deep: true, immediate: true });

// Carte prête (style chargé) : couche du cercle de rayon + marqueurs
watch(() => mapStore.isInitialized, (ready) => {
  if (ready) {
    ensureRadiusLayer();
    updateSessionMarkers();
    if (mapStore.userLocation && showUserLocation.value) {
      updateUserMarker();
    }
    updateRadiusCircle();
  }
}, { immediate: true });

onUnmounted(() => {
  // Clean up user marker
  if (userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  }
  
  // Clean up session markers
  sessionMarkers.value.forEach(marker => marker.remove());
  sessionMarkers.value.clear();

  mapStore.stopLocationWatch();
  mapStore.cleanup();
  off('sharing.new_session');
  off('sharing.session.stopped');
  stopSessionsRefresh();
});

function handleSearch() {
  router.push('/search');
}

function startSharing() {
  router.push('/share');
}

// CTA pédagogique : en mode attente (grisé), un tap bascule en mode « à bord ».
// Déjà en partage : jamais de seconde session, on retourne à la mienne.
function onCtaTap() {
  if (intent.value === 'wait') {
    switchIntent('board');
  } else if (sharingStore.hasActiveShare && sharingStore.currentSession) {
    router.push({ name: 'share-session', params: { token: sharingStore.currentSession.sessionToken } });
  } else {
    startSharing();
  }
}

// Create or update user location marker (carte détenue par le store)
function updateUserMarker() {
  const map = mapStore.map;
  if (!map || !mapStore.userLocation) {
    return;
  }

  const position = mapStore.userLocation;
  
  // Remove existing user marker
  if (userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  }

  if (!showUserLocation.value) {
    return;
  }

  // Create user marker
  const el = document.createElement('div');
  el.style.width = '24px';
  el.style.height = '24px';
  el.style.backgroundColor = '#123C43';
  el.style.borderRadius = '50%';
  el.style.border = '3px solid white';
  el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
  el.style.display = 'flex';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';
  el.style.cursor = 'pointer';
  
  const iconEl = document.createElement('span');
  iconEl.className = 'material-symbols-outlined';
  iconEl.style.fontSize = '14px';
  iconEl.style.color = 'white';
  iconEl.textContent = 'my_location';
  el.appendChild(iconEl);
  
  el.title = 'Ma position';
  
  userMarker.value = new maplibregl.Marker({ element: el, anchor: 'center' });
  userMarker.value.setLngLat([position.coords.longitude, position.coords.latitude]);
  
  // Add popup
  const accuracy = position.coords.accuracy ? position.coords.accuracy.toFixed(0) + 'm' : 'N/A';
  userMarker.value.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(
    `<div style="min-width: 120px;"><strong>Ma position</strong><br>Précision: ${accuracy}</div>`
  ));
  
  userMarker.value.addTo(map);

  // Center map on user if it's the first location
  if (map.getZoom() < 10) {
    map.flyTo({
      center: [position.coords.longitude, position.coords.latitude],
      zoom: 14,
      duration: 1000
    });
  }
}

// Toggle user location visibility (marqueur + cercle de rayon)
function toggleUserLocation() {
  showUserLocation.value = !showUserLocation.value;
  if (!showUserLocation.value && userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  } else if (showUserLocation.value && mapStore.userLocation) {
    updateUserMarker();
  }
  updateRadiusCircle();
}

// --- Cercle de rayon autour de l'utilisateur ---
function circleGeoJSON(lat: number, lng: number, radiusMeters: number): any {
  const R = 6371000;
  const points = 64;
  const coords: number[][] = [];
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  for (let i = 0; i < points; i++) {
    const bearing = ((i * 360) / points) * (Math.PI / 180);
    const d = radiusMeters / R;
    const lat2 = Math.asin(
      Math.sin(latRad) * Math.cos(d) + Math.cos(latRad) * Math.sin(d) * Math.cos(bearing)
    );
    const lng2 =
      lngRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(d) * Math.cos(latRad),
        Math.cos(d) - Math.sin(latRad) * Math.sin(lat2)
      );
    coords.push([(lng2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }
  coords.push(coords[0]);
  return {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] }, properties: {} },
    ],
  };
}

const EMPTY_GEOJSON: any = { type: 'FeatureCollection', features: [] };

function ensureRadiusLayer() {
  const map = mapStore.map;
  if (!map) return;
  const addLayer = () => {
    if (!map.getSource('user-radius')) {
      map.addSource('user-radius', { type: 'geojson', data: EMPTY_GEOJSON });
      map.addLayer({
        id: 'user-radius-fill',
        type: 'fill',
        source: 'user-radius',
        paint: { 'fill-color': '#16A6A0', 'fill-opacity': 0.08 },
      });
      map.addLayer({
        id: 'user-radius-line',
        type: 'line',
        source: 'user-radius',
        paint: { 'line-color': '#16A6A0', 'line-width': 2, 'line-opacity': 0.6 },
      });
    }
    updateRadiusCircle();
  };
  if (map.isStyleLoaded()) {
    addLayer();
  } else {
    map.once('load', addLayer);
  }
}

function updateRadiusCircle() {
  const map = mapStore.map;
  if (!map) return;
  const source = map.getSource('user-radius') as maplibregl.GeoJSONSource | undefined;
  if (!source) return;
  const u = userCoords.value;
  if (!u || !showUserLocation.value) {
    source.setData(EMPTY_GEOJSON);
    return;
  }
  source.setData(circleGeoJSON(u.latitude, u.longitude, RADIUS_METERS));
}

// Update session markers on the map (sessions dans le rayon uniquement)
function updateSessionMarkers() {
  const map = mapStore.map;
  if (!map) return;

  // Clear existing session markers
  sessionMarkers.value.forEach(marker => marker.remove());
  sessionMarkers.value.clear();

  // Add markers for each session within radius
  sessionsInRadius.value.forEach(session => {
    const position = sessionPosition(session);

    if (!position) return;

    const el = document.createElement('div');
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.backgroundColor = session.line?.color || '#FF6B35';
    el.style.borderRadius = '50%';
    el.style.border = '3px solid white';
    el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.cursor = 'pointer';

    const iconEl = document.createElement('span');
    iconEl.className = 'material-symbols-outlined';
    iconEl.style.fontSize = '14px';
    iconEl.style.color = 'white';
    iconEl.textContent = 'directions_bus';
    el.appendChild(iconEl);

    el.title = `Ligne ${session.line?.code || 'N/A'} - ${session.line?.name || ''}`;

    const marker = new maplibregl.Marker({ element: el, anchor: 'center' });
    marker.setLngLat([position.longitude, position.latitude]);

    // Add popup
    const dist = distanceLabel({ latitude: position.latitude, longitude: position.longitude });
    const popupContent = `
      <div style="min-width: 150px;">
        <strong>Ligne ${session.line?.code || 'N/A'}</strong><br>
        ${session.line?.name || ''}<br>
        Statut: ${session.status === 'ACTIVE' ? 'En direct' : session.status}${dist ? `<br>À ${dist} de vous` : ''}
      </div>
    `;
    marker.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupContent));

    marker.addTo(map);
    sessionMarkers.value.set(session.id, marker);
  });
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- App Header -->
    <header class="bg-primary text-on-primary px-page-margin pt-gutter-md pb-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center justify-between gap-gutter-sm">
        <div class="flex items-center gap-gutter-sm">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-secondary text-on-secondary" aria-hidden="true">
            <span class="material-symbols-outlined text-[20px]">directions_bus</span>
          </span>
          <div class="flex flex-col">
            <span class="font-headline text-headline-md text-on-primary leading-tight">MobiTrace</span>
            <span class="font-label text-label-sm text-on-primary/80">Bus SOTRA · Abidjan</span>
          </div>
        </div>
        <router-link to="/about" aria-label="Comment fonctionne MobiTrace" class="inline-flex items-center justify-center w-9 h-9 rounded border border-on-primary/25 text-on-primary hover:bg-surface/10 transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">help_outline</span>
        </router-link>
      </div>

    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Double intention : deux usages explicites (attente vs à bord) -->
      <section aria-label="Votre situation actuelle" class="flex flex-col gap-gutter-xs">
        <div v-if="coachVisible" class="bg-primary text-on-primary rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm shadow-sm" role="status">
          <p class="font-body text-body-sm text-pretty flex items-center gap-gutter-xs">
            <span class="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">touch_app</span>
            <span>Deux usages : attendre un bus ou être à bord — touchez pour basculer.</span>
          </p>
          <button type="button" @click="dismissCoach" aria-label="Fermer l'aide" class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded hover:bg-surface/10 transition-colors">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
          </button>
        </div>

        <div class="grid grid-cols-2 gap-gutter-sm" role="radiogroup" aria-label="Votre situation actuelle">
          <button type="button" role="radio" :aria-checked="intent === 'wait'" @click="switchIntent('wait')" class="min-h-[72px] rounded-lg border p-gutter-md flex flex-col items-start gap-1 text-left transition-all duration-state-change ease-state-change" :class="intent === 'wait' ? 'border-2 border-secondary bg-surface text-on-surface shadow-sm' : 'border border-outline/20 bg-surface/70 text-on-surface hover:border-secondary'">
            <span class="inline-flex items-center justify-center w-8 h-8 rounded" :class="intent === 'wait' ? 'bg-secondary text-on-secondary' : 'bg-background text-primary'" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]">hail</span>
            </span>
            <span class="font-title text-title-sm text-on-surface">J'attends un bus</span>
            <span class="font-body text-body-sm text-on-surface/70">Consulter les bus proches</span>
          </button>
          <button type="button" role="radio" :aria-checked="intent === 'board'" @click="switchIntent('board')" class="min-h-[72px] rounded-lg border p-gutter-md flex flex-col items-start gap-1 text-left transition-all duration-state-change ease-state-change" :class="intent === 'board' ? 'border-2 border-secondary bg-surface text-on-surface shadow-sm' : 'border border-outline/20 bg-surface/70 text-on-surface hover:border-secondary'" :aria-describedby="coachVisible ? 'intent-coach-hint' : undefined">
            <span class="inline-flex items-center justify-center w-8 h-8 rounded" :class="intent === 'board' ? 'bg-secondary text-on-secondary' : 'bg-background text-primary'" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]" :class="{ 'animate-pulse': coachVisible }">share_location</span>
            </span>
            <span class="font-title text-title-sm text-on-surface">Je suis à bord</span>
            <span class="font-body text-body-sm text-on-surface/70">Partager ma position</span>
          </button>
        </div>

        <p id="intent-coach-hint" class="font-body text-body-sm text-on-surface/75 text-center" role="status">{{ intentHint }}</p>
      </section>

      <!-- Search Bar -->
      <form role="search" class="w-full flex items-center bg-surface text-on-surface rounded-md border border-outline/20 shadow-sm px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary" @submit.prevent="handleSearch">
        <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
        <input type="search" v-model="searchQuery" aria-label="Rechercher une ligne SOTRA" placeholder="Où allez-vous ? (Ligne 19, Plateau…)" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
      </form>

      <!-- Localisés à proximité (bus récemment signalés, agrégés par ligne) -->
      <section aria-label="Bus les plus proches" class="flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between">
          <h2 class="font-label text-label-sm text-primary uppercase">Localisés à proximité</h2>
          <router-link to="/line-tracking" class="font-label text-label-sm text-primary underline underline-offset-4 hover:text-secondary">Voir tout</router-link>
        </div>

        <div v-if="nearbyBuses.length > 0" class="grid grid-cols-2 gap-gutter-sm">
          <router-link v-for="(bus, idx) in nearbyBuses" :key="bus.lineId + bus.direction" :to="bus.sessionToken ? `/track/${bus.sessionToken}` : '/line-tracking'" class="bg-surface text-on-surface rounded-md p-gutter-md flex flex-col gap-gutter-xs shadow-sm" :class="idx === 0 ? 'border border-secondary' : 'border border-outline/15 hover:border-secondary'">
            <div class="flex items-center justify-between gap-gutter-xs">
              <span class="inline-flex items-center justify-center px-gutter-sm h-6 rounded-sm bg-primary text-on-primary">
                <span class="font-mono text-mono-sm tabular-nums">{{ bus.line?.code || 'L?' }}</span>
              </span>
              <span v-if="bus.reliability === 'recoupe'" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-success text-on-success">
                <span class="font-label text-label-sm">Recoupé</span>
              </span>
              <span v-else-if="bus.freshness === 'recent'" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-secondary text-on-secondary">
                <span class="font-label text-label-sm">Récent</span>
              </span>
              <span v-else-if="bus.freshness === 'old'" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-warning text-on-warning">
                <span class="font-label text-label-sm">Ancien</span>
              </span>
              <span v-else-if="bus.freshness === 'expired'" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-background text-on-background border border-outline/20">
                <span class="font-label text-label-sm">Expiré</span>
              </span>
            </div>
            <p class="font-title text-title-md text-on-surface truncate">{{ bus.line?.name || 'Ligne SOTRA' }}</p>
            <span class="font-mono text-mono-sm text-primary tabular-nums">{{ bus.direction === 'retour' ? 'Retour' : 'Aller' }} · {{ formatAge(bus) }}<span v-if="distanceLabel(bus)"> · {{ distanceLabel(bus) }}</span></span>
          </router-link>
        </div>

        <div v-else class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex flex-col gap-gutter-xs">
          <h3 class="font-title text-title-md text-on-surface">Aucune position récente</h3>
          <p class="font-body text-body-sm text-on-surface/80 text-pretty">
            Aucune position récente n'a été partagée pour l'instant. Cela ne signifie pas qu'aucun bus ne circule.
          </p>
        </div>
      </section>

      <!-- Interactive Map Viewport -->
      <section aria-label="Carte des bus SOTRA à Abidjan" class="relative w-full rounded-lg border border-outline/20 bg-surface overflow-hidden shadow-sm">
        <!-- Map Top Controls -->
        <div class="absolute top-gutter-md left-gutter-md right-gutter-md z-10 flex items-center justify-between pointer-events-none">
          <span class="pointer-events-auto inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-surface text-primary border border-outline/15 shadow-sm">
            <span class="inline-block w-2 h-2 rounded-full bg-success" aria-hidden="true"></span>
            <span class="font-label text-label-sm">{{ sessionsInRadius.length }} bus localisés</span>
          </span>
          <button type="button" @click="toggleUserLocation" aria-label="Afficher/Masquer ma position" class="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface text-primary border border-outline/20 shadow-sm hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change" :class="{ 'bg-primary text-on-primary': showUserLocation }">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">my_location</span>
          </button>
        </div>

        <!-- Real Map -->
        <div ref="mapRef" class="relative w-full h-[230px] bg-background"></div>
      </section>

      <!-- Pinned Action Bar (pédagogique : en attente, le tap bascule à bord) -->
      <div class="flex flex-col gap-gutter-xs mt-auto">
        <button type="button" @click="onCtaTap" :aria-label="intent === 'wait' ? 'Passer en mode Je suis à bord pour partager votre position' : 'Je partage ma position dans le bus'" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-md py-gutter-md rounded-md font-label shadow-sm active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change" :class="intent === 'board' ? 'bg-secondary text-on-secondary hover:opacity-90 ring-2 ring-primary ring-offset-2 ring-offset-background' : 'bg-surface text-on-surface/40 border border-outline/20 hover:border-secondary hover:text-on-surface/70'">
          <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
          <span class="font-label text-label-lg">Je partage ma position dans le bus</span>
        </button>
        <p class="font-body text-body-sm text-on-surface/70 text-center">
          {{ intent === 'wait' ? 'Passez en mode « Je suis à bord » pour partager votre position.' : "Vous aidez les voyageurs à l'arrêt à suivre votre bus en temps réel." }}
        </p>
      </div>
    </main>

    <!-- Bottom Navigation -->
    <nav aria-label="Navigation principale" class="sticky bottom-0 z-20 bg-surface border-t border-outline/15 px-gutter-sm py-gutter-xs grid grid-cols-3 items-center">
      <a href="/" aria-current="page" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-primary">
        <span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">map</span>
        <span class="font-label text-label-sm">Carte</span>
      </a>
      <a href="/search" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-on-surface/70 hover:text-primary">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">route</span>
        <span class="font-label text-label-sm">Lignes</span>
      </a>
      <a href="/share" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-on-surface/70 hover:text-primary">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">report_problem</span>
        <span class="font-label text-label-sm">Signaler</span>
      </a>
    </nav>
  </div>
</template>

<style scoped>
</style>