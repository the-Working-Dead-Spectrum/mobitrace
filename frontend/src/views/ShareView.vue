<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import { useSharingStore } from '@/stores/sharing';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();
const mapStore = useMapStore();
const sharingStore = useSharingStore();

const selectedLine = ref('L19');
const selectedDirection = ref(0);
const vehicleNumber = ref('4182');
const unknownVehicle = ref(false);
const consentGiven = ref(true);

const lineData: Record<string, { name: string; dirs: string[] }> = {
  'L19': { name: 'Cocody ↔ Plateau', dirs: ['Vers Plateau · Gare Sud', 'Vers Cocody · Angré'] },
  'L44': { name: 'Yopougon ↔ Adjamé', dirs: ['Vers Adjamé · Liberté', 'Vers Yopougon · Siporex'] },
  'L27': { name: 'Abobo ↔ Plateau', dirs: ['Vers Plateau · Cité Adm.', 'Vers Abobo · Mairie'] },
  'L81': { name: 'Marcory ↔ Plateau', dirs: ['Vers Plateau · Gare Sud', 'Vers Marcory · Zone 4'] },
};

const lines = ref([
  { code: 'L19', name: 'Ligne 19 · Cocody ↔ Plateau' },
  { code: 'L44', name: 'Ligne 44 · Yopougon ↔ Adjamé' },
  { code: 'L27', name: 'Ligne 27 · Abobo ↔ Plateau' },
  { code: 'L81', name: 'Ligne 81 · Marcory ↔ Plateau' },
]);

const filteredLines = ref(lines.value);

const selectedLineName = computed(() => lineData[selectedLine.value]?.name || '');
const direction0 = computed(() => lineData[selectedLine.value]?.dirs[0] || '');
const direction1 = computed(() => lineData[selectedLine.value]?.dirs[1] || '');

const searchQuery = ref('');

function filterLines() {
  const q = searchQuery.value.trim().toLowerCase();
  if (q.length === 0) {
    filteredLines.value = lines.value;
  } else {
    filteredLines.value = lines.value.filter(l => l.name.toLowerCase().includes(q));
  }
}

function selectLine(code: string) {
  selectedLine.value = code;
}

function selectDirection(idx: number) {
  selectedDirection.value = idx;
}

function toggleUnknownVehicle() {
  unknownVehicle.value = !unknownVehicle.value;
  if (unknownVehicle.value) {
    vehicleNumber.value = '';
  } else {
    vehicleNumber.value = '4182';
  }
}

const canStart = computed(() => consentGiven.value);

async function startSharing() {
  if (!canStart.value) return;
  try {
    // Find the line ID from mapStore
    const line = mapStore.lines.find(l => l.code === selectedLine.value.replace('L', ''));
    const lineId = line?.id || mapStore.lines[0]?.id;
    if (!lineId) return;

    const session = await sharingStore.startSession({
      lineId,
      vehicleId: undefined,
      direction: selectedDirection.value === 0 ? 'aller' : 'retour',
      contributorName: undefined,
    });
    router.push({ name: 'share-session', params: { token: session.sessionToken } });
  } catch (err) {
    console.error('Failed to start sharing:', err);
  }
}

function goBack() {
  router.back();
}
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
          <span class="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-primary text-on-primary">
            <span class="font-mono text-mono-sm tabular-nums">{{ selectedLine }}</span>
            <span class="font-label text-label-sm">{{ selectedLineName }}</span>
          </span>
        </div>

        <form role="search" class="w-full flex flex-col gap-gutter-xs" @submit.prevent>
          <div class="flex items-center bg-background text-on-surface rounded border border-outline/25 px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary">
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
            <input v-model="searchQuery" @input="filterLines" type="search" aria-label="Rechercher une ligne SOTRA" placeholder="Rechercher une ligne (ex. 19, Cocody…)" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0">
          </div>
          <ul role="listbox" aria-label="Lignes disponibles" class="bg-surface text-on-surface rounded border border-outline/15 divide-y divide-outline/10 overflow-hidden">
            <li v-for="line in filteredLines" :key="line.code" role="option" @click="selectLine(line.code)" class="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer hover:bg-background" :class="{ 'bg-background': selectedLine === line.code }">
              <span class="font-body text-body-sm text-on-surface">{{ line.name }}</span>
              <span class="font-mono text-mono-sm text-primary tabular-nums">{{ line.code }}</span>
            </li>
          </ul>
        </form>
      </section>

      <!-- Step 2: Direction Selection -->
      <section aria-labelledby="step-dir-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex flex-col gap-0.5">
          <h2 id="step-dir-heading" class="font-title text-title-md text-primary">2. Direction du bus</h2>
          <p class="font-body text-body-sm text-on-surface/80">Évite de confondre deux bus circulant en sens opposé.</p>
        </div>

        <div class="grid grid-cols-1 gap-gutter-sm" role="radiogroup" aria-label="Sens de circulation">
          <button type="button" @click="selectDirection(0)" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change" :class="selectedDirection === 0 ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">{{ direction0 }}</span>
            <span class="material-symbols-outlined text-[20px]" :class="selectedDirection === 0 ? '' : 'text-on-surface/60'" aria-hidden="true">{{ selectedDirection === 0 ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
          <button type="button" @click="selectDirection(1)" class="w-full text-left px-gutter-md py-gutter-sm min-h-[48px] rounded flex items-center justify-between gap-gutter-sm transition-colors duration-state-change" :class="selectedDirection === 1 ? 'bg-primary text-on-primary border border-primary' : 'bg-background text-on-surface border border-outline/20 hover:border-secondary'">
            <span class="font-label text-label-lg">{{ direction1 }}</span>
            <span class="material-symbols-outlined text-[20px]" :class="selectedDirection === 1 ? '' : 'text-on-surface/60'" aria-hidden="true">{{ selectedDirection === 1 ? 'radio_button_checked' : 'radio_button_unchecked' }}</span>
          </button>
        </div>
      </section>

      <!-- Step 3: Vehicle Number -->
      <section aria-labelledby="step-vehicle-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex flex-col gap-0.5">
          <h2 id="step-vehicle-heading" class="font-title text-title-md text-primary">3. Numéro du véhicule</h2>
          <p class="font-body text-body-sm text-on-surface/80">Distinct du numéro de ligne SOTRA.</p>
        </div>

        <div class="flex items-center rounded border border-outline/25 px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary" :class="unknownVehicle ? 'bg-background opacity-50' : 'bg-background'">
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">directions_bus</span>
          <input v-model="vehicleNumber" type="text" inputmode="numeric" maxlength="6" :disabled="unknownVehicle" aria-label="Numéro propre du véhicule" placeholder="Ex. 4182" class="w-full bg-transparent border-0 p-0 font-mono text-mono-md text-primary placeholder:text-on-surface/50 focus:ring-0 tabular-nums">
        </div>

        <label class="flex items-center gap-gutter-sm cursor-pointer select-none">
          <input v-model="unknownVehicle" type="checkbox" @change="toggleUnknownVehicle" class="w-5 h-5 rounded-sm border-outline/40 text-primary focus:ring-secondary">
          <span class="font-body text-body-sm text-on-surface">Numéro absent ou illisible (fiabilité réduite)</span>
        </label>

        <div v-if="unknownVehicle" class="bg-warning/20 border border-warning rounded px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <span class="material-symbols-outlined text-on-warning text-[18px] mt-0.5 shrink-0" aria-hidden="true">info</span>
          <p class="font-body text-body-sm text-on-warning text-pretty">
            La position sera affichée avec le statut « À vérifier » sans fusion avec un véhicule identifié.
          </p>
        </div>
      </section>

      <!-- Step 4: Consent -->
      <section aria-labelledby="step-consent-heading" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <h2 id="step-consent-heading" class="font-title text-title-md text-primary">4. Consentement au partage</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          Votre position est partagée anonymement pendant le trajet pour aider les voyageurs à l'arrêt. Vous pouvez l'arrêter à tout moment.
        </p>
        <label class="flex items-start gap-gutter-sm bg-background rounded p-gutter-md border border-outline/15 cursor-pointer select-none">
          <input v-model="consentGiven" type="checkbox" class="w-5 h-5 mt-0.5 rounded-sm border-outline/40 text-secondary focus:ring-secondary shrink-0">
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