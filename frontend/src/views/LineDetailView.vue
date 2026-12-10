<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import BottomNav from '@/components/layout/BottomNav.vue';

const route = useRoute();
const router = useRouter();
const mapStore = useMapStore();

const lineId = computed(() => route.params.lineId as string);
const direction = ref(0);

const line = computed(() => mapStore.lines.find((l) => l.id === lineId.value));
const lineCode = computed(() => line.value?.code || '');
const lineName = computed(() => line.value?.name || '');

const currentRoute = computed(() => {
  const routes = line.value?.routes || [];
  const dir = direction.value === 0 ? 'aller' : 'retour';
  return routes.find((r: any) => r.direction === dir) || routes[0];
});

const currentStops = computed(() => {
  const r = currentRoute.value;
  return (r?.stops || []).map((s: any, idx: number) => ({
    name: s.name,
    type: s.isTerminus ? 'terminus' : 'stop',
    vehicle: null,
    idx,
  }));
});

const directionTabs = computed(() => {
  const routes = line.value?.routes || [];
  return routes.map((r: any, i: number) => {
    const stops = r?.stops || [];
    const start = stops[0]?.name || 'Départ';
    const end = stops[stops.length - 1]?.name || 'Terminus';
    return { label: `Vers ${end}`, idx: i };
  });
});

function switchDirection(idx: number) {
  direction.value = idx;
}

function goBack() {
  router.back();
}

function startSharing() {
  router.push('/share');
}

onMounted(() => {
  if (mapStore.lines.length === 0) {
    mapStore.loadLines();
  }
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

      <section aria-labelledby="stops-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="stops-heading" class="font-title text-title-md text-primary">Arrêts connus</h2>
          <span class="font-label text-label-sm text-on-surface/70">Données vérifiées</span>
        </div>
        <ol class="flex flex-col gap-gutter-sm border-l-2 border-primary/25 ml-gutter-sm pl-gutter-md">
          <li v-for="(stop, idx) in currentStops" :key="idx" class="relative flex items-center justify-between gap-gutter-sm py-gutter-xs">
            <span class="absolute w-3 h-3 rounded-full border-2 border-surface" :class="stop.type === 'terminus' ? 'bg-primary -left-[21px]' : 'bg-surface border-primary -left-[21px]'" aria-hidden="true"></span>
            <span class="font-body text-body-md text-on-surface font-normal">{{ stop.name }}</span>
            <span v-if="stop.type === 'terminus' && idx === 0" class="font-label text-label-sm text-on-surface/70">Départ</span>
            <span v-else-if="stop.type === 'terminus' && idx === currentStops.length - 1" class="font-label text-label-sm text-on-surface/70">Terminus</span>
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
