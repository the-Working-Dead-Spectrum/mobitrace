<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMapStore } from '@/stores/map';
import BottomNav from '@/components/layout/BottomNav.vue';
import { sharingApi } from '@/services/api';
import { useSocket } from '@/composables/useSocket';

const router = useRouter();
const mapStore = useMapStore();
const { socket, connect, on, off } = useSocket();

const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const searchQuery = ref('');
const selectedLineFilter = ref('all');
const selectedBusId = ref<string | null>(null);
const showSelectedCard = ref(true);
const sharedSessions = ref<any[]>([]);
const sharedSessionsLoading = ref(false);
const sessionsRefreshInterval = ref<ReturnType<typeof setInterval> | null>(null);
const userMarker = ref<maplibregl.Marker | null>(null);
const sessionMarkers = ref<Map<string, maplibregl.Marker>>(new Map());
const showUserLocation = ref(true);

const lineFilters = ref([
  { code: 'all', label: 'Toutes' },
]);

const selectedBus = computed(() => mapStore.vehicles.find((v) => v.id === selectedBusId.value));

const filteredBuses = computed(() => {
  if (selectedLineFilter.value === 'all') return mapStore.vehicles;
  return mapStore.vehicles.filter((v) => v.lineId === selectedLineFilter.value);
});

const isEmptyLine = computed(() => filteredBuses.value.length === 0 && searchQuery.value !== '');

async function loadActiveSessions(silent = false) {
  if (!silent) {
    sharedSessionsLoading.value = true;
  }
  try {
    const response = await sharingApi.getAllActive();
    const data = response.data.data || response.data;
    sharedSessions.value = data.slice(0, 10);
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
  }, 5000);
}

function stopSessionsRefresh() {
  if (sessionsRefreshInterval.value) {
    clearInterval(sessionsRefreshInterval.value);
    sessionsRefreshInterval.value = null;
  }
}

onMounted(() => {
  if (mapRef.value) {
    mapStore.initialize(mapRef.value);
    mapStore.startLocationWatch();
  }
  
  // Connect to WebSocket for real-time updates (no token needed for public sessions)
  connect('');
  
  loadActiveSessions();
  
  // Listen for new sessions via WebSocket
  on('sharing.new_session', (newSession: any) => {
    // Add new session to the list if not already present
    if (!sharedSessions.value.some(s => s.id === newSession.id)) {
      sharedSessions.value = [newSession, ...sharedSessions.value].slice(0, 10);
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

// Watch for user location changes
watch(() => mapStore.userLocation, (newLocation) => {
  if (newLocation && showUserLocation.value) {
    updateUserMarker();
  }
}, { immediate: true });

// Watch for active sessions changes
watch(() => sharedSessions.value, (newSessions) => {
  if (newSessions.length > 0 && mapInstance.value) {
    updateSessionMarkers();
  }
}, { deep: true, immediate: true });

onUnmounted(() => {
  // Clean up user marker
  if (userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  }
  
  // Clean up session markers
  sessionMarkers.value.forEach(marker => marker.remove());
  sessionMarkers.value.clear();
  
  mapInstance.value?.remove();
  mapStore.stopLocationWatch();
  mapStore.cleanup();
  off('sharing.new_session');
  off('sharing.session.stopped');
  stopSessionsRefresh();
});

function selectBus(id: string) {
  selectedBusId.value = id;
  showSelectedCard.value = true;
}

function selectLineFilter(code: string) {
  if (code === 'all') {
    router.push('/line-tracking');
    return;
  }
  selectedLineFilter.value = code;
  if (mapStore.vehicles.length > 0) {
    selectBus(mapStore.vehicles[0].id);
  } else {
    selectedBusId.value = null;
    showSelectedCard.value = false;
  }
}

function handleSearch() {
  router.push('/search');
}

function startSharing() {
  router.push('/share');
}

// Create or update user location marker
function updateUserMarker() {
  if (!mapInstance.value || !mapStore.userLocation) {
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
  
  userMarker.value.addTo(mapInstance.value);
  
  // Center map on user if it's the first location
  if (mapInstance.value.getZoom() < 10) {
    mapInstance.value.flyTo({
      center: [position.coords.longitude, position.coords.latitude],
      zoom: 14,
      duration: 1000
    });
  }
}

// Toggle user location visibility
function toggleUserLocation() {
  showUserLocation.value = !showUserLocation.value;
  if (!showUserLocation.value && userMarker.value) {
    userMarker.value.remove();
    userMarker.value = null;
  } else if (showUserLocation.value && mapStore.userLocation) {
    updateUserMarker();
  }
}

// Update session markers on the map
function updateSessionMarkers() {
  if (!mapInstance.value) return;

  // Clear existing session markers
  sessionMarkers.value.forEach(marker => marker.remove());
  sessionMarkers.value.clear();

  // Add markers for each active session
  sharedSessions.value.forEach(session => {
    const position = session.positions?.[0] || 
      (session.lastLatitude && session.lastLongitude ? 
        { latitude: session.lastLatitude, longitude: session.lastLongitude } : null);
    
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
    
    el.title = `Bus ${session.vehicle?.plateNumber || 'N/A'} - Ligne ${session.line?.code || 'N/A'}`;
    
    const marker = new maplibregl.Marker({ element: el, anchor: 'center' });
    marker.setLngLat([position.longitude, position.latitude]);
    
    // Add popup
    const popupContent = `
      <div style="min-width: 150px;">
        <strong>Bus ${session.vehicle?.plateNumber || 'N/A'}</strong><br>
        Ligne: ${session.line?.code || 'N/A'}<br>
        Statut: ${session.status}
      </div>
    `;
    marker.setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupContent));
    
    marker.addTo(mapInstance.value);
    sessionMarkers.value.set(session.id, marker);
  });
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- App Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-secondary text-on-secondary" aria-hidden="true">
          <span class="material-symbols-outlined text-[20px]">directions_bus</span>
        </span>
        <div class="flex flex-col">
          <span class="font-headline text-headline-md text-on-primary leading-tight">MobiTrace</span>
          <span class="font-label text-label-sm text-on-primary/80">Abidjan · Pilote citoyen</span>
        </div>
      </div>
      <router-link to="/line-tracking" aria-label="Voir les bus d'une ligne" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">directions_bus</span>
      </router-link>
      <a href="#transparence" aria-label="Informations et confidentialité" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">info</span>
      </a>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Search Bar -->
      <form role="search" class="w-full flex items-center bg-surface text-on-surface rounded-md border border-outline/20 shadow-sm px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary" @submit.prevent="handleSearch">
        <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
        <input type="search" v-model="searchQuery" aria-label="Rechercher une ligne ou un arrêt SOTRA" placeholder="Rechercher une ligne (ex. 19, Plateau…)" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
        <button type="submit" aria-label="Lancer la recherche" class="inline-flex items-center justify-center w-9 h-9 rounded bg-background text-primary hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </button>
      </form>

      <!-- Quick Line Filter Strip -->
      <div class="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs" role="group" aria-label="Filtrer par ligne">
        <button v-for="filter in lineFilters" :key="filter.code" type="button" @click="selectLineFilter(filter.code)" class="shrink-0 inline-flex items-center px-gutter-md min-h-[36px] rounded-full font-label text-label-sm transition-colors duration-state-change" :class="selectedLineFilter === filter.code ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface border border-outline/20 hover:border-secondary'">
          <span>{{ filter.label }}</span>
        </button>
      </div>

      <!-- Interactive Map Viewport -->
      <section aria-label="Carte des bus SOTRA à Abidjan" class="relative w-full rounded-lg border border-outline/20 bg-surface overflow-hidden shadow-sm">
        <!-- Map Top Controls -->
        <div class="absolute top-gutter-md left-gutter-md right-gutter-md z-10 flex items-center justify-between pointer-events-none">
          <span class="pointer-events-auto inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-surface text-primary border border-outline/15 shadow-sm">
            <span class="inline-block w-2 h-2 rounded-full bg-success" aria-hidden="true"></span>
            <span class="font-label text-label-sm">{{ mapStore.activeVehicles.length }} bus localisés</span>
          </span>
          <button type="button" @click="toggleUserLocation" aria-label="Afficher/Masquer ma position" class="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface text-primary border border-outline/20 shadow-sm hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change" :class="{ 'bg-primary text-on-primary': showUserLocation }">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">my_location</span>
          </button>
        </div>

        <!-- Real Map -->
        <div ref="mapRef" class="relative w-full h-[225px] bg-background"></div>

        <!-- Map Legend Footer -->
        <div class="bg-surface px-gutter-md py-gutter-sm border-t border-outline/10 flex items-center justify-between gap-gutter-sm">
          <div class="flex items-center gap-gutter-md">
            <span class="inline-flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-success" aria-hidden="true"></span>
              <span class="font-label text-label-sm text-on-surface">Récent</span>
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-warning" aria-hidden="true"></span>
              <span class="font-label text-label-sm text-on-surface">Ancien</span>
            </span>
          </div>
          <span class="font-body text-body-sm text-on-surface/70">Données voyageurs</span>
        </div>
      </section>

      <!-- Selected Bus Card -->
      <article v-if="showSelectedCard && selectedBus && !isEmptyLine" class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-sm">
        <header class="flex items-start justify-between gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <span class="inline-flex items-center justify-center min-w-[40px] h-8 px-gutter-sm rounded bg-primary text-on-primary font-mono tabular-nums">
              <span class="font-mono text-mono-md">{{ selectedBus.line?.code || 'L?' }}</span>
            </span>
            <div>
              <h2 class="font-title text-title-md text-on-surface">{{ selectedBus.line?.name || 'Ligne SOTRA' }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">{{ selectedBus.plateNumber }}</p>
            </div>
          </div>
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label bg-success text-on-success">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
            <span class="font-label text-label-sm">Actif</span>
          </span>
        </header>
        <div class="flex items-center justify-between pt-gutter-xs border-t border-outline/10">
          <p class="font-body text-body-sm text-on-surface/80">Position en temps réel</p>
          <span class="font-mono text-mono-sm text-primary tabular-nums">Il y a peu</span>
        </div>
      </article>

      <!-- Empty State Card -->
      <article v-if="isEmptyLine" class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-sm">
        <header>
          <h2 class="font-title text-title-md text-on-surface">Aucun bus sur cette ligne</h2>
          <p class="font-body text-body-sm text-on-surface/80">Aucun véhicule n\'est actuellement localisé sur cette ligne.</p>
        </header>
      </article>

      <!-- Primary CTA -->
      <button type="button" @click="startSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Je partage ma position dans le bus</span>
      </button>

      <!-- Recently Located Buses -->
      <section aria-label="Bus récemment localisés" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 class="font-title text-title-md text-primary">Bus sur le réseau</h2>
          <a href="/line-tracking" class="font-label text-label-sm text-primary underline underline-offset-4 hover:text-secondary">Toutes les lignes</a>
        </div>

        <div class="flex flex-col gap-gutter-sm">
          <div v-for="bus in mapStore.vehicles" :key="bus.id" role="button" tabindex="0" @click="selectBus(bus.id)" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-md hover:border-secondary transition-colors duration-state-change ease-state-change cursor-pointer">
            <div class="flex items-center gap-gutter-md">
              <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">{{ bus.line?.code }}</span>
              <div>
                <h3 class="font-title text-title-md text-on-surface">{{ bus.line?.name }}</h3>
                <p class="font-body text-body-sm text-on-surface/80">{{ bus.plateNumber }} · {{ bus.capacity || 70 }} places</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
          </div>
        </div>
      </section>

      <!-- Live Sharing Sessions -->
      <section aria-label="Partages de position en cours" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 class="font-title text-title-md text-primary">Partages en cours</h2>
        </div>

        <div v-if="sharedSessionsLoading" class="flex items-center justify-center py-gutter-lg">
          <span class="font-body text-body-sm text-on-surface/60">Chargement…</span>
        </div>

        <div v-else-if="sharedSessions.length === 0" class="text-center py-gutter-lg">
          <span class="material-symbols-outlined text-[32px] text-on-surface/30" aria-hidden="true">location_on</span>
          <p class="font-body text-body-sm text-on-surface/70 mt-gutter-sm">Aucun partage en cours pour l'instant</p>
        </div>

        <div v-else class="flex flex-col gap-gutter-sm">
          <div v-for="session in sharedSessions" :key="session.id" class="bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-md">
            <div class="flex items-center gap-gutter-md">
              <div class="flex flex-col">
                <h3 class="font-title text-title-sm text-on-surface">{{ session.line?.code || 'L?' }} · {{ session.line?.name || 'Ligne SOTRA' }}</h3>
                <p class="font-body text-body-xs text-on-surface/70">{{ session.vehicle?.plateNumber || 'Véhicule inconnu' }}</p>
              </div>
              <span class="inline-flex items-center gap-1 px-gutter-xs py-0.5 rounded text-[10px] font-label" :class="session.status === 'ACTIVE' ? 'bg-success text-on-success' : 'bg-warning text-on-warning'">
                {{ session.status === 'ACTIVE' ? 'En direct' : 'Fin suspectée' }}
              </span>
            </div>
            <div class="flex items-end gap-gutter-xs">
              <span v-if="session.positions?.[0]?.speed" class="font-mono text-mono-sm text-on-surface tabular-nums">{{ session.positions[0].speed.toFixed(0) }} km/h</span>
              <span v-else class="font-mono text-mono-sm text-on-surface/40 tabular-nums">-- km/h</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <nav aria-label="Navigation principale" class="sticky bottom-0 z-20 bg-surface border-t border-outline/15 px-gutter-sm py-gutter-xs grid grid-cols-4 items-center">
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
      <a href="/profile" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-on-surface/70 hover:text-primary">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">person</span>
        <span class="font-label text-label-sm">Compte</span>
      </a>
    </nav>
  </div>
</template>

<style scoped>
</style>