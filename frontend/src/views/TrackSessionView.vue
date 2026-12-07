<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSharingStore } from '@/stores/sharing';
import { useSocket } from '@/composables/useSocket';
import { useMapStore } from '@/stores/map';
import BottomNav from '@/components/layout/BottomNav.vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const route = useRoute();
const router = useRouter();
const sharingStore = useSharingStore();
const mapStore = useMapStore();
const { socket, connect, on, off, isConnected } = useSocket();

const token = computed(() => route.params.token as string);
const sessionId = computed(() => sharingStore.currentSession?.id);
const lineId = computed(() => sharingStore.currentSession?.lineId);
const isLoading = ref(true);
const hasError = ref(false);
const errorMessage = ref('');

const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const positionMarker = ref<maplibregl.Marker | null>(null);

const lastPosition = computed(() => sharingStore.lastPosition);
const sessionStatus = computed(() => sharingStore.sessionStatus);
const isActive = computed(() => sharingStore.isActive);

let positionRefreshTimer: ReturnType<typeof setInterval> | null = null;

function formatPosition(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

async function loadSession() {
  try {
    await sharingStore.loadSession(token.value);
    await connect(token.value);
    setupSocketListeners();

    // Join session room for session-level events
    if (sessionId.value) {
      (socket as any)?.emit('join-session', { sessionId: sessionId.value });
    }
    // Join line room for position updates
    if (lineId.value) {
      (socket as any)?.emit('join-line', { lineId: lineId.value });
    }

    // Poll position every 5 seconds as fallback
    positionRefreshTimer = setInterval(() => {
      if (isActive.value && sessionId.value) {
        sharingStore.loadSession(token.value).catch(() => {});
      }
    }, 5000);
  } catch (err) {
    hasError.value = true;
    errorMessage.value = err.response?.data?.message || 'Session introuvable';
  } finally {
    isLoading.value = false;
  }
}

function setupSocketListeners() {
  on('bus.position.updated', (data: any) => {
    if (lineId.value && data.lineId === lineId.value && data.latitude && data.longitude) {
      updateMapPosition(data.latitude, data.longitude);
    }
  });

  on('sharing.session.stopped', (data: any) => {
    if (sessionId.value && data.sessionId === sessionId.value) {
      // Session stopped by owner - could redirect or show stopped state
    }
  });

  on('sharing.trip.terminus_reached', (data: any) => {
    if (sessionId.value && data.sessionId === sessionId.value) {
      // Terminus reached
    }
  });

  on('sharing.trip.suspected_end', (data: any) => {
    if (sessionId.value && data.sessionId === sessionId.value) {
      // Suspected end
    }
  });

  on('bus.position.expired', (data: any) => {
    // Handle position expiry
  });
}

function updateMapPosition(lat: number, lng: number) {
  if (!mapInstance.value) return;

  if (positionMarker.value) {
    positionMarker.value.setLngLat([lng, lat]);
    mapInstance.value.flyTo({ center: [lng, lat], zoom: 15, duration: 1000 });
  } else {
    positionMarker.value = new maplibregl.Marker({ color: '#123C43' })
      .setLngLat([lng, lat])
      .addTo(mapInstance.value);
    mapInstance.value.flyTo({ center: [lng, lat], zoom: 15, duration: 1000 });
  }
}

function initializeMap() {
  if (!mapRef.value || mapInstance.value) return;

  mapInstance.value = new maplibregl.Map({
    container: mapRef.value,
    style: {
      version: 8,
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

  // If we already have a last position, show it
  if (lastPosition.value) {
    updateMapPosition(lastPosition.value.latitude, lastPosition.value.longitude);
  }
}

onMounted(() => {
  loadSession();
});

onUnmounted(() => {
  if (positionRefreshTimer) clearInterval(positionRefreshTimer);
  off('bus.position.updated');
  off('sharing.session.stopped');
  off('sharing.trip.terminus_reached');
  off('sharing.trip.suspected_end');
  off('bus.position.expired');
  mapInstance.value?.remove();
  mapInstance.value = null;
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <button @click="router.push('/')" aria-label="Retour à la carte" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <div class="flex flex-col">
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Suivi en direct</h1>
        <span class="font-label text-label-sm text-on-primary/80">Position du bus partagée</span>
      </div>
    </header>

    <!-- Error State -->
    <section v-if="hasError" class="flex-1 flex flex-col items-center justify-center text-center p-gutter-lg">
      <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">error</span>
      <h2 class="font-title text-title-md text-on-surface mt-gutter-md">Session introuvable</h2>
      <p class="font-body text-body-sm text-on-surface/80 mt-gutter-sm">{{ errorMessage }}</p>
      <button @click="router.push('/')" class="mt-gutter-lg inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-secondary text-on-secondary font-label hover:opacity-90">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">map</span>
        <span class="font-label text-label-lg">Revenir à la carte</span>
      </button>
    </section>

    <!-- Loading State -->
    <section v-if="isLoading && !hasError" class="flex-1 flex flex-col items-center justify-center text-center p-gutter-lg">
      <span class="material-symbols-outlined text-[32px] text-primary animate-pulse" aria-hidden="true">bus</span>
      <p class="font-body text-body-sm text-on-surface/80 mt-gutter-sm">Chargement de la session...</p>
    </section>

    <!-- Active Tracking State -->
    <section v-if="!isLoading && !hasError && sessionId" class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Live Map -->
      <div ref="mapRef" class="w-full h-[225px] bg-background rounded-lg border border-outline/20 shadow-sm"></div>

      <!-- Session Info Card -->
      <article class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <header class="flex items-center justify-between gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">
              {{ sharingStore.currentSession?.line?.code || '--' }}
            </span>
            <div class="flex flex-col">
              <h2 class="font-title text-title-md text-on-surface">{{ sharingStore.currentSession?.line?.name || 'Ligne SOTRA' }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">
                {{ sharingStore.currentSession?.direction === 'retour' ? 'Retour' : 'Aller' }}
              </p>
            </div>
          </div>
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="isActive ? 'bg-success text-on-success' : 'bg-background text-on-background'">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ isActive ? 'sensors' : 'sensors_off' }}</span>
            <span class="font-label text-label-sm">{{ isActive ? 'Actif' : 'Inactif' }}</span>
          </span>
        </header>

        <!-- Position Display -->
        <div class="bg-background rounded-lg p-gutter-md border border-outline/10 flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-sm text-on-surface/70">Position actuelle</span>
            <span class="font-label text-label-sm text-primary">{{ isConnected ? 'En direct' : 'Dernière connue' }}</span>
          </div>
          <div v-if="lastPosition" class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">location_on</span>
            <span class="font-mono text-mono-sm text-on-surface tabular-nums">{{ formatPosition(lastPosition.latitude, lastPosition.longitude) }}</span>
          </div>
          <div v-if="lastPosition?.accuracy !== undefined" class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-on-surface/50 text-[16px]" aria-hidden="true">gps_fixed</span>
            <span class="font-body text-body-xs text-on-surface/70">Précision ±{{ lastPosition.accuracy }} m</span>
          </div>
          <div class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-on-surface/50 text-[16px]" aria-hidden="true">schedule</span>
            <span class="font-body text-body-xs text-on-surface/70">{{ lastPosition?.timestamp ? new Date(lastPosition.timestamp).toLocaleTimeString('fr-FR') : '--' }}</span>
          </div>
        </div>

        <!-- Stats -->
        <div v-if="sharingStore.stats" class="grid grid-cols-2 gap-gutter-sm">
          <div class="bg-background rounded-lg p-gutter-sm text-center">
            <span class="font-label text-label-sm text-on-surface/70 block">Distance</span>
            <span class="font-mono text-mono-md text-primary tabular-nums">{{ sharingStore.stats.totalDistanceKm.toFixed(1) }} km</span>
          </div>
          <div class="bg-background rounded-lg p-gutter-sm text-center">
            <span class="font-label text-label-sm text-on-surface/70 block">Envois</span>
            <span class="font-mono text-mono-md text-primary tabular-nums">{{ sharingStore.stats.totalPositions }}</span>
          </div>
        </div>
      </article>

      <!-- Privacy Notice -->
      <aside class="bg-surface rounded-md border border-outline/15 p-gutter-md flex flex-col gap-gutter-sm">
        <div class="flex items-start gap-gutter-sm">
          <span class="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0" aria-hidden="true">lock</span>
          <p class="font-body text-body-sm text-on-surface/85 text-pretty">
            Cette position est partagée anonymement par le passager du bus. Le suivi s'arrête automatiquement lorsque la session prend fin.
          </p>
        </div>
      </aside>
    </section>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>

<style scoped>
.animate-pulse {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>