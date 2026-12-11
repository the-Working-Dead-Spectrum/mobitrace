<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import { sharingApi } from '@/services/api';
import BottomNav from '@/components/layout/BottomNav.vue';

const route = useRoute();
const router = useRouter();
const mapStore = useMapStore();

const lineId = computed(() => route.params.lineId as string);
const direction = ref(0);

const line = computed(() => mapStore.lines.find((l) => l.id === lineId.value));
const lineCode = computed(() => line.value?.code || '');
const lineName = computed(() => line.value?.name || '');

const directionRoutes = computed(() => {
  const routes = line.value?.routes || [];
  return ['aller', 'retour']
    .map((dir) => routes.find((r: any) => r.direction === dir))
    .filter(Boolean);
});

const currentRoute = computed(() => directionRoutes.value[direction.value] || directionRoutes.value[0]);

const currentDirection = computed(() => currentRoute.value?.direction || (direction.value === 0 ? 'aller' : 'retour'));

const currentStops = computed(() => {
  const r = currentRoute.value;
  return (r?.stops || []).map((s: any, idx: number) => ({
    code: s.code,
    name: s.name,
    type: s.isTerminus ? 'terminus' : 'stop',
    latitude: s.latitude ?? s.geometry?.coordinates?.[1] ?? null,
    longitude: s.longitude ?? s.geometry?.coordinates?.[0] ?? null,
    vehicle: null,
    idx,
  }));
});

const directionTabs = computed(() => {
  return directionRoutes.value.map((r: any, i: number) => {
    const stops = r?.stops || [];
    const end = stops[stops.length - 1]?.name || 'Terminus';
    return { label: `Vers ${end}`, idx: i };
  });
});

// Bus signalés (agrégés par ligne + direction, backend)
const activeBuses = ref<any[]>([]);
const busesLoading = ref(false);

const currentBuses = computed(() =>
  activeBuses.value.filter((b) => b.direction === currentDirection.value)
);

const busCountLabel = computed(
  () => `${currentBuses.value.length} bus récent${currentBuses.value.length > 1 ? 's' : ''}`
);

const terminusName = computed(() => {
  const stops = currentStops.value;
  return stops[stops.length - 1]?.name || '';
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

// Nearest stop to the (aggregated) bus position on the current direction
const nearestStopToBus = computed(() => {
  const bus = currentBuses.value[0];
  if (!bus || typeof bus.latitude !== 'number' || typeof bus.longitude !== 'number') return null;
  let best: (typeof currentStops.value)[number] | null = null;
  let bestDist = Infinity;
  for (const stop of currentStops.value) {
    if (typeof stop.latitude !== 'number' || typeof stop.longitude !== 'number') continue;
    const d = haversineDistance(bus.latitude, bus.longitude, stop.latitude, stop.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = stop;
    }
  }
  return best;
});

function formatAge(entry: any): string {
  const mins =
    entry.ageMinutes ??
    (entry.lastPositionAt ? (Date.now() - new Date(entry.lastPositionAt).getTime()) / 60000 : null);
  if (mins === null || !Number.isFinite(mins)) return '';
  if (mins < 1) return "à l'instant";
  return `il y a ${Math.round(mins)} min`;
}

function isBusHere(stop: (typeof currentStops.value)[number]): boolean {
  return nearestStopToBus.value !== null && nearestStopToBus.value.idx === stop.idx;
}

async function loadActiveBuses() {
  busesLoading.value = true;
  try {
    const response = await sharingApi.getActiveSessionsByLine();
    const data = response.data.data || response.data;
    activeBuses.value = (data || []).filter((b: any) => b.lineId === lineId.value);
  } catch (err) {
    console.warn('Failed to load active buses:', err);
    activeBuses.value = [];
  } finally {
    busesLoading.value = false;
  }
}

function switchDirection(idx: number) {
  direction.value = idx;
}

function goBack() {
  router.back();
}

function startSharing() {
  router.push('/share');
}

function goTracking() {
  router.push('/line-tracking');
}

onMounted(() => {
  if (mapStore.lines.length === 0) {
    mapStore.loadLines();
  }
  loadActiveBuses();
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <button @click="goBack" aria-label="Retour à la carte" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        </button>
        <div class="flex items-center gap-gutter-sm">
          <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-secondary text-on-secondary font-mono tabular-nums">
            <span class="font-mono text-mono-md">{{ lineCode }}</span>
          </span>
          <div class="flex flex-col">
            <h1 class="font-headline text-headline-md text-on-primary leading-tight">Ligne {{ lineCode }}</h1>
            <span class="font-label text-label-sm text-on-primary/80">{{ lineName }}</span>
          </div>
        </div>
      </div>
    </header>

    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin pt-gutter-md pb-gutter-xl overflow-y-auto">
      <section aria-label="Sens du parcours" class="bg-surface rounded-lg border border-outline/15 p-gutter-xs grid grid-cols-2 gap-gutter-xs shadow-sm">
        <button v-for="tab in directionTabs" :key="tab.idx" type="button" @click="switchDirection(tab.idx)" class="min-h-[44px] px-gutter-sm py-gutter-xs rounded font-label text-label-sm text-center transition-colors duration-state-change" :class="direction === tab.idx ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface hover:bg-background'">
          <span class="font-label text-label-sm">{{ tab.label }}</span>
        </button>
      </section>

      <!-- Bus signalés sur la direction sélectionnée -->
      <section aria-labelledby="buses-heading" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="buses-heading" class="font-title text-title-md text-primary">Bus signalés</h2>
          <span class="font-label text-label-sm text-on-surface/75">{{ busCountLabel }}</span>
        </div>

        <p v-if="busesLoading" class="font-body text-body-sm text-on-surface/70">Chargement des bus signalés…</p>

        <div v-else-if="currentBuses.length > 0" class="flex flex-col gap-gutter-sm">
          <div v-for="bus in currentBuses" :key="bus.lineId + bus.direction" role="button" tabindex="0" @click="goTracking" @keydown.enter="goTracking" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-sm hover:border-secondary cursor-pointer">
            <div class="flex flex-col gap-0.5 min-w-0">
              <div class="flex items-center gap-gutter-sm">
                <span class="font-mono text-mono-md text-primary tabular-nums">Ligne {{ lineCode }}</span>
                <!-- Fiabilité -->
                <span v-if="bus.reliability === 'recoupe'" class="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success text-on-success font-label">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
                  <span class="font-label text-label-sm">Recoupé</span>
                </span>
                <!-- Fraîcheur -->
                <span v-else-if="bus.freshness === 'recent'" class="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success text-on-success font-label">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
                  <span class="font-label text-label-sm">Récent</span>
                </span>
                <span v-else-if="bus.freshness === 'old'" class="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-warning text-on-warning font-label">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">history</span>
                  <span class="font-label text-label-sm">Ancien</span>
                </span>
                <span v-else-if="bus.freshness === 'expired'" class="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-background text-on-background font-label border border-outline/20">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
                  <span class="font-label text-label-sm">Expiré</span>
                </span>
              </div>
              <p class="font-body text-body-sm text-on-surface/80 truncate">
                <span v-if="nearestStopToBus">Près de {{ nearestStopToBus.name }}</span>
                <span v-else>{{ currentDirection === 'retour' ? 'Retour' : 'Aller' }}</span>
              </p>
            </div>
            <div class="flex items-center gap-gutter-xs shrink-0">
              <span class="font-mono text-mono-sm text-primary tabular-nums">{{ formatAge(bus) }}</span>
              <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">chevron_right</span>
            </div>
          </div>
        </div>

        <div v-else class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex flex-col gap-gutter-xs">
          <h3 class="font-title text-title-md text-on-surface">Aucun bus localisé vers {{ terminusName }}</h3>
          <p class="font-body text-body-sm text-on-surface/80 text-pretty">
            Aucune position récente n'a été partagée dans ce sens. Cela ne signifie pas qu'aucun bus ne circule.
          </p>
        </div>
      </section>

      <section aria-labelledby="stops-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="stops-heading" class="font-title text-title-md text-primary">Arrêts connus</h2>
          <span class="font-label text-label-sm text-on-surface/70">Données vérifiées</span>
        </div>
        <ol class="flex flex-col gap-gutter-sm border-l-2 border-primary/25 ml-gutter-sm pl-gutter-md">
          <li v-for="(stop, idx) in currentStops" :key="idx" class="relative flex items-center justify-between gap-gutter-sm py-gutter-xs" :class="{ 'bg-background rounded px-gutter-sm -ml-gutter-sm': isBusHere(stop) }">
            <span class="absolute w-3 h-3 rounded-full border-2 border-surface" :class="isBusHere(stop) ? 'bg-success -left-[13px] w-3.5 h-3.5' : stop.type === 'terminus' ? 'bg-primary -left-[21px]' : 'bg-surface border-primary -left-[21px]'" aria-hidden="true"></span>
            <span class="font-body text-body-md" :class="isBusHere(stop) ? 'text-primary' : 'text-on-surface font-normal'">{{ stop.name }}</span>
            <span v-if="idx === 0" class="font-label text-label-sm text-on-surface/70">Départ</span>
            <span v-else-if="idx === currentStops.length - 1" class="font-label text-label-sm text-on-surface/70">Terminus</span>
            <span v-else-if="isBusHere(stop)" class="font-mono text-mono-sm text-primary tabular-nums">Bus ici</span>
          </li>
        </ol>
      </section>

      <button type="button" @click="startSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Je partage ma position dans le bus</span>
      </button>
    </main>

    <BottomNav />
  </div>
</template>
