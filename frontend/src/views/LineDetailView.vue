<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const route = useRoute();
const router = useRouter();

const lineCode = ref('L19');
const direction = ref(0);

const lineNames: Record<string, string> = {
  'L19': 'Cocody ↔ Plateau',
  'L44': 'Yopougon ↔ Adjamé',
  'L27': 'Abobo ↔ Plateau',
};

const lineName = computed(() => lineNames[lineCode.value] || 'Cocody ↔ Plateau');

const directionTabs = ref([
  { label: 'Vers Plateau', idx: 0 },
  { label: 'Vers Cocody', idx: 1 },
]);

const busesDir0 = ref([
  { id: '4182', plate: '4182', status: 'Recoupé', icon: 'verified', badgeClass: 'bg-success text-on-success', location: 'Près de Cocody St Jean', time: 'il y a 2 min' },
  { id: '4209', plate: '4209', status: 'Récent', icon: 'schedule', badgeClass: 'bg-secondary text-on-secondary', location: 'Près de Carrefour La Vie', time: 'il y a 5 min' },
]);

const stopsDir0 = ref([
  { name: 'Angré Terminus', type: 'terminus', vehicle: null },
  { name: 'Carrefour Djorogobité', type: 'stop', vehicle: null },
  { name: 'Cocody St Jean', type: 'current', vehicle: 'Véh. 4182' },
  { name: 'Carrefour La Vie', type: 'current', vehicle: 'Véh. 4209' },
  { name: 'Plateau · Cité Adm.', type: 'stop', vehicle: null },
  { name: 'Plateau · Gare Sud', type: 'terminus', vehicle: null },
]);

const stopsDir1 = ref([
  { name: 'Plateau · Gare Sud', type: 'terminus', vehicle: null },
  { name: 'Plateau · Cité Adm.', type: 'stop', vehicle: null },
  { name: 'Carrefour La Vie', type: 'stop', vehicle: null },
  { name: 'Cocody St Jean', type: 'stop', vehicle: null },
  { name: 'Carrefour Djorogobité', type: 'stop', vehicle: null },
  { name: 'Angré Terminus', type: 'terminus', vehicle: null },
]);

const busCount = computed(() => direction.value === 0 ? '2 bus récents' : '0 bus récent');

const currentBuses = computed(() => direction.value === 0 ? busesDir0.value : []);
const currentStops = computed(() => direction.value === 0 ? stopsDir0.value : stopsDir1.value);

function switchDirection(idx: number) {
  direction.value = idx;
}

function goBack() {
  router.back();
}

function startSharing() {
  router.push('/share');
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Contextual Detail Header -->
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
            <h1 class="font-headline text-headline-md text-on-primary leading-tight">Ligne {{ lineCode.replace('L', '') }}</h1>
            <span class="font-label text-label-sm text-on-primary/80">{{ lineName }}</span>
          </div>
        </div>
      </div>
      <a href="#signaler" aria-label="Signaler une perturbation" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">report_problem</span>
      </a>
    </header>

    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin pt-gutter-md pb-gutter-xl overflow-y-auto">
      <!-- Direction Switcher -->
      <section aria-label="Sens du parcours" class="bg-surface rounded-lg border border-outline/15 p-gutter-xs grid grid-cols-2 gap-gutter-xs shadow-sm">
        <button v-for="tab in directionTabs" :key="tab.idx" type="button" @click="switchDirection(tab.idx)" class="min-h-[44px] px-gutter-sm py-gutter-xs rounded font-label text-label-sm text-center transition-colors duration-state-change" :class="direction === tab.idx ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface hover:bg-background'">
          <span class="font-label text-label-sm">{{ tab.label }}</span>
        </button>
      </section>

      <!-- Recently Reported Buses -->
      <section aria-labelledby="buses-heading" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="buses-heading" class="font-title text-title-md text-primary">Bus signalés</h2>
          <span class="font-label text-label-sm text-on-surface/75">{{ busCount }}</span>
        </div>

        <div v-if="direction === 0" class="flex flex-col gap-gutter-sm">
          <div v-for="bus in currentBuses" :key="bus.id" role="button" tabindex="0" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-sm hover:border-secondary cursor-pointer transition-colors duration-state-change">
            <div class="flex flex-col gap-0.5">
              <div class="flex items-center gap-gutter-sm">
                <span class="font-mono text-mono-md text-primary tabular-nums">Véh. {{ bus.plate }}</span>
                <span class="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label" :class="bus.badgeClass">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ bus.icon }}</span>
                  <span class="font-label text-label-sm">{{ bus.status }}</span>
                </span>
              </div>
              <p class="font-body text-body-sm text-on-surface/80">{{ bus.location }}</p>
            </div>
            <div class="flex items-center gap-gutter-xs shrink-0">
              <span class="font-mono text-mono-sm text-primary tabular-nums">{{ bus.time }}</span>
              <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">chevron_right</span>
            </div>
          </div>
        </div>

        <div v-else class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex flex-col gap-gutter-xs">
          <h3 class="font-title text-title-md text-on-surface">Aucun bus localisé vers Cocody</h3>
          <p class="font-body text-body-sm text-on-surface/80 text-pretty">
            Aucune position récente n'a été partagée dans ce sens. Cela ne signifie pas qu'aucun bus ne circule.
          </p>
        </div>
      </section>

      <!-- Known Stops Timeline -->
      <section aria-labelledby="stops-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 id="stops-heading" class="font-title text-title-md text-primary">Arrêts connus</h2>
          <span class="font-label text-label-sm text-on-surface/70">Données vérifiées</span>
        </div>

        <ol class="flex flex-col gap-gutter-sm border-l-2 border-primary/25 ml-gutter-sm pl-gutter-md">
          <li v-for="(stop, idx) in currentStops" :key="idx" class="relative flex items-center justify-between gap-gutter-sm py-gutter-xs" :class="{ 'bg-background rounded px-gutter-sm -ml-gutter-sm': stop.type === 'current' }">
            <span class="absolute w-3 h-3 rounded-full border-2 border-surface" :class="stop.type === 'terminus' ? 'bg-primary -left-[21px]' : stop.type === 'current' ? 'bg-success w-3.5 h-3.5 -left-[13px]' : 'bg-surface border-primary -left-[21px]'" aria-hidden="true"></span>
            <span class="font-body text-body-md text-on-surface font-normal" :class="{ 'text-primary': stop.type === 'current' }">{{ stop.name }}</span>
            <span v-if="stop.vehicle" class="font-mono text-mono-sm text-primary tabular-nums">{{ stop.vehicle }}</span>
            <span v-else-if="stop.type === 'terminus' && idx === 0" class="font-label text-label-sm text-on-surface/70">Départ</span>
            <span v-else-if="stop.type === 'terminus' && idx === currentStops.length - 1" class="font-label text-label-sm text-on-surface/70">Terminus</span>
          </li>
        </ol>
      </section>

      <!-- Primary CTA -->
      <button type="button" @click="startSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Je partage ma position dans le bus</span>
      </button>
    </main>

    <!-- Bottom Navigation -->
    <nav aria-label="Navigation principale" class="sticky bottom-0 z-20 bg-surface border-t border-outline/15 px-gutter-sm py-gutter-xs grid grid-cols-4 items-center">
      <a href="/" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-on-surface/70 hover:text-primary">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">map</span>
        <span class="font-label text-label-sm">Carte</span>
      </a>
      <a href="/search" aria-current="page" class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs text-primary">
        <span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">route</span>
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