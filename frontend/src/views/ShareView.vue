<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import { useSharingStore } from '@/stores/sharing';
import BottomNav from '@/components/layout/BottomNav.vue';
import type { DestinationType } from '@/types/api';

const router = useRouter();
const mapStore = useMapStore();
const sharingStore = useSharingStore();

const selectedLine = ref<string | null>(null);
const selectedDirection = ref<'aller' | 'retour'>('aller');
const destinationType = ref<DestinationType>('terminus');
const alightingStopId = ref<string | null>(null);
const alightingStopName = ref<string | null>(null);
const consentGiven = ref(false);

const searchQuery = ref('');
const stopSearchQuery = ref('');

const selectedLineData = computed(() => {
  if (!selectedLine.value) return null;
  const line = mapStore.lines.find((l) => l.id === selectedLine.value);
  if (!line) return null;

  const allerRoute = line.routes?.find((r) => r.direction === 'aller');
  const retourRoute = line.routes?.find((r) => r.direction === 'retour');

  const getStartEnd = (route: any) => {
    const stops = route?.stops || [];
    const start = stops[0]?.name || 'Départ';
    const terminus = [...stops].reverse().find((s: any) => s.isTerminus) || stops[stops.length - 1];
    const end = terminus?.name || 'Arrivée';
    return { start, end };
  };

  const aller = getStartEnd(allerRoute);
  const retour = getStartEnd(retourRoute);

  return {
    code: line.code,
    name: line.name,
    dirs: [
      `${aller.start} → ${aller.end}`,
      `${retour.start} → ${retour.end}`,
    ],
    allerStart: aller.start,
    allerEnd: aller.end,
    retourStart: retour.start,
    retourEnd: retour.end,
  };
});

const filteredLines = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (q.length > 0) console.log(`🔍 Recherche ligne : "${q}"`);
  if (q.length === 0) return mapStore.lines;
  return mapStore.lines.filter(
    (l) => l.code.toLowerCase().includes(q) || l.name.toLowerCase().includes(q),
  );
});

const selectedLineName = computed(() => selectedLineData.value?.name || '');
const selectedLineCode = computed(() => selectedLineData.value?.code || '');
const direction0 = computed(() => selectedLineData.value?.dirs[0] || '');
const direction1 = computed(() => selectedLineData.value?.dirs[1] || '');

const selectedRoute = computed(() => {
  if (!selectedLine.value) return null;
  const line = mapStore.lines.find((l) => l.id === selectedLine.value);
  if (!line?.routes) return null;
  return line.routes.find((r) => r.direction === selectedDirection.value);
});

const directionStops = computed(() => {
  const route = selectedRoute.value;
  if (!route?.stops) return [];
  return [...route.stops].sort((a, b) => a.sequence - b.sequence);
});

const filteredStops = computed(() => {
  const q = stopSearchQuery.value.trim().toLowerCase();
  if (q.length === 0) return directionStops.value;
  return directionStops.value.filter(
    (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
  );
});

function selectStop(stop: any) {
  alightingStopId.value = stop.code;
  alightingStopName.value = stop.name;
  stopSearchQuery.value = stop.name;
}

function filterLines() {
  // filteredLines is computed, searchQuery drives it
}

function selectLine(code: string) {
  const line = mapStore.lines.find((l) => l.code === code);
  selectedLine.value = line?.id || null;
  console.log(`🚌 Ligne sélectionnée : ${code} → ${line?.name}`);
}

function selectDirection(idx: number) {
  selectedDirection.value = idx === 0 ? 'aller' : 'retour';
}

const canStart = computed(() => consentGiven.value && !!selectedLine.value);

// Consentement mémorisé localement (donné lors d'un partage précédent)
function onConsentChange() {
  if (!consentGiven.value) {
    try {
      localStorage.removeItem('mt-consent-given');
    } catch {
      // storage unavailable
    }
  }
}

async function startSharing() {
  if (!canStart.value || !selectedLine.value) return;
  // Garde anti-doublon : un partage est déjà actif sur cet appareil
  if (sharingStore.hasActiveShare && sharingStore.currentSession) {
    router.push({ name: 'share-session', params: { token: sharingStore.currentSession.sessionToken } });
    return;
  }
  try {
    const session = await sharingStore.startSession({
      lineId: selectedLine.value,
      vehicleId: undefined,
      routeId: selectedRoute.value?.id,
      direction: selectedDirection.value,
      contributorName: undefined,
      destinationType: destinationType.value,
      alightingStopId: destinationType.value === 'stop' ? alightingStopId.value : undefined,
      alightingStopName: destinationType.value === 'stop' ? alightingStopName.value : undefined,
    });
    router.push({ name: 'share-session', params: { token: session.sessionToken } });
  } catch (err) {
    console.error('Failed to start sharing:', err);
  }
}

function goBack() {
  router.back();
}

onMounted(() => {
  // Consentement déjà donné lors d'un partage précédent : ne pas le redemander
  try {
    if (localStorage.getItem('mt-consent-given') === '1') {
      consentGiven.value = true;
    }
  } catch {
    // storage unavailable
  }

  if (mapStore.lines.length === 0) {
    mapStore.loadLines();
  }
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Task Flow Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <button @click="goBack" aria-label="Retour à la carte" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        </button>
        <div class="flex flex-col">
          <h1 class="font-headline text-headline-md text-on-primary leading-tight">Démarrer le partage</h1>
          <span class="font-label text-label-sm text-on-primary/80">Déclaration du bus SOTRA</span>
        </div>
      </div>
    </header>

    <!-- Main Focused Form Content -->
    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Step 1: Line Search -->
      <section aria-labelledby="step-line-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="step-line-heading" class="font-title text-title-md text-primary">1. Ligne SOTRA</h2>
          <span v-if="selectedLineData" class="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-primary text-on-primary">
            <span class="font-mono text-mono-sm tabular-nums">{{ selectedLineCode }}</span>
            <span class="font-label text-label-sm">{{ selectedLineName }}</span>
          </span>
        </div>

        <form role="search" class="w-full flex flex-col gap-gutter-xs" @submit.prevent>
          <div class="flex items-center bg-background text-on-surface rounded border border-outline/25 px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary">
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
            <input v-model="searchQuery" @input="filterLines" type="search" aria-label="Rechercher une ligne SOTRA" placeholder="Rechercher une ligne (ex. 19, Cocody…)" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
          </div>
          <ul v-if="searchQuery.trim().length > 0" role="listbox" aria-label="Lignes disponibles" class="bg-surface text-on-surface rounded border border-outline/15 divide-y divide-outline/10 overflow-hidden">
            <li v-for="line in filteredLines" :key="line.id" role="option" @click="selectLine(line.code)" class="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer hover:bg-background" :class="{ 'bg-background': selectedLine === line.id }">
              <span class="font-body text-body-sm text-on-surface">{{ line.name }}</span>
              <span class="font-mono text-mono-sm text-primary tabular-nums">{{ line.code }}</span>
            </li>
          </ul>
          <div v-if="searchQuery.trim().length > 0 && filteredLines.length === 0" class="px-gutter-md py-gutter-sm text-center">
            <span class="font-body text-body-sm text-on-surface/60">Aucune ligne trouvée</span>
          </div>
          <div v-if="!searchQuery.trim().length" class="px-gutter-md py-gutter-sm text-center text-on-surface/40">
            Tapez un numéro de ligne (ex. 19) pour chercher
          </div>
        </form>
      </section>

      <!-- Step 2: Direction Selection -->
      <section v-if="selectedLine" aria-labelledby="step-dir-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex flex-col gap-0.5">
          <h2 id="step-dir-heading" class="font-title text-title-md text-primary">2. Direction du bus</h2>
          <p class="font-body text-body-sm text-on-surface/80">Évite de confondre deux bus circulant en sens opposé.</p>
        </div>

        <div class="grid grid-cols-1 gap-gutter-sm" role="radiogroup" aria-label="Sens de circulation">
          <button type="button" @click="selectDirection(0)" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change" :class="selectedDirection === 'aller' ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">{{ direction0 }}</span>
            <span class="material-symbols-outlined text-[20px]" :class="selectedDirection === 'aller' ? '' : 'text-on-surface/60'" aria-hidden="true">{{ selectedDirection === 'aller' ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
          <button type="button" @click="selectDirection(1)" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change" :class="selectedDirection === 'retour' ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">{{ direction1 }}</span>
            <span class="material-symbols-outlined text-[20px]" :class="selectedDirection === 'retour' ? '' : 'text-on-surface/60'" aria-hidden="true">{{ selectedDirection === 'retour' ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
        </div>
      </section>

      <!-- Step 3: Destination Selection -->
      <section v-if="selectedLine" aria-labelledby="step-dest-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex flex-col gap-0.5">
          <h2 id="step-dest-heading" class="font-title text-title-md text-primary">3. Vous descendez où ?</h2>
          <p class="font-body text-body-sm text-on-surface/80">Cela aide à détecter la fin de votre trajet.</p>
        </div>

        <div class="grid grid-cols-2 gap-gutter-sm" role="radiogroup" aria-label="Type de destination">
          <button type="button" @click="destinationType = 'terminus'" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change" :class="destinationType === 'terminus' ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">Terminus</span>
            <span class="material-symbols-outlined text-[20px]" :class="destinationType === 'terminus' ? '' : 'text-on-surface/60'" aria-hidden="true">{{ destinationType === 'terminus' ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
          <button type="button" @click="destinationType = 'stop'" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change" :class="destinationType === 'stop' ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">Un arrêt précis</span>
            <span class="material-symbols-outlined text-[20px]" :class="destinationType === 'stop' ? '' : 'text-on-surface/60'" aria-hidden="true">{{ destinationType === 'stop' ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
        </div>

        <div v-if="destinationType === 'stop'" class="flex flex-col gap-gutter-sm">
          <div class="flex items-center bg-background text-on-surface rounded border border-outline/25 px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary">
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
            <input v-model="stopSearchQuery" type="search" aria-label="Rechercher un arrêt" placeholder="Rechercher un arrêt…" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
          </div>
          <ul role="listbox" aria-label="Arrêts de la ligne" class="bg-surface text-on-surface rounded border border-outline/15 divide-y divide-outline/10 overflow-hidden max-h-[200px] overflow-y-auto">
            <li v-for="stop in filteredStops" :key="stop.code" role="option" @click="selectStop(stop)" class="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer hover:bg-background" :class="{ 'bg-background': alightingStopId === stop.code }">
              <span class="font-body text-body-sm text-on-surface">{{ stop.name }}</span>
              <span class="material-symbols-outlined text-[18px]" :class="alightingStopId === stop.code ? 'text-primary' : 'text-on-surface/60'" aria-hidden="true">{{ alightingStopId === stop.code ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
            </li>
            <li v-if="filteredStops.length === 0" class="px-gutter-md py-gutter-sm text-center text-on-surface/60">Aucun arrêt trouvé</li>
          </ul>
        </div>

        <p v-if="destinationType === 'terminus'" class="font-body text-body-xs text-on-surface/60 text-center">
          Le trajet ira jusqu'au terminus de la ligne sélectionnée.
        </p>
      </section>

      <!-- Step 4: Consent (was 3) -->
      <section v-if="selectedLine" aria-labelledby="step-consent-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <h2 id="step-consent-heading" class="font-title text-title-md text-primary">4. Consentement au partage</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          Votre position est partagée anonymement pendant le trajet pour aider les voyageurs à l'arrêt. Vous pouvez l'arrêter à tout moment.
        </p>
        <label class="flex items-start gap-gutter-sm bg-background rounded p-gutter-md border border-outline/15 cursor-pointer select-none">
          <input v-model="consentGiven" @change="onConsentChange" type="checkbox" class="w-5 h-5 mt-0.5 rounded-sm border-outline/40 text-secondary focus:ring-secondary shrink-0">
          <span class="font-body text-body-sm text-on-surface font-normal">
            J'accepte de partager ma position pendant ce trajet en bus SOTRA.
          </span>
        </label>
      </section>

      <!-- Primary CTA -->
      <button type="button" @click="startSharing" :disabled="!canStart" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-opacity duration-state-change ease-state-change" :class="{ 'opacity-45 pointer-events-none': !canStart }">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Démarrer le partage</span>
      </button>
    </main>
  </div>
</template>
