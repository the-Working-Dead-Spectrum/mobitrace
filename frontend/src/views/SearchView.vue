<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();
const mapStore = useMapStore();

const searchQuery = ref('');
const selectedType = ref<'all' | 'line' | 'stop'>('all');

const searchResults = computed(() => {
  if (!searchQuery.value.trim()) return [];
  const query = searchQuery.value.toLowerCase();
  console.log(`🔍 Recherche : "${query}" (type: ${selectedType.value})`);
  const results: any[] = [];

  if (selectedType.value === 'all' || selectedType.value === 'line') {
    mapStore.lines.forEach((line) => {
      if (line.code.toLowerCase().includes(query) || line.name.toLowerCase().includes(query)) {
        results.push({ type: 'line', ...line });
      }
    });
  }

  if (selectedType.value === 'all' || selectedType.value === 'stop') {
    mapStore.lines.forEach((line) => {
      line.routes?.forEach((route) => {
        route.stops?.forEach((stop) => {
          if (stop.name.toLowerCase().includes(query) || stop.code.toLowerCase().includes(query)) {
            results.push({
              type: 'stop',
              ...stop,
              lineId: line.id,
              lineCode: line.code,
              lineName: line.name,
              routeId: route.id,
              direction: route.direction,
            });
          }
        });
      });
    });
  }

  return results;
});

function selectResult(result: any) {
  console.log(`🎯 Sélection : ${result.type} "${result.code}" (${result.name})`);
  if (result.type === 'line') {
    router.push({ name: 'line-detail', params: { lineId: result.id } });
  } else if (result.type === 'stop') {
    router.push({
      name: 'line-detail',
      params: { lineId: result.lineId },
      query: { stop: result.code, stopName: result.name },
    });
  }
}

function goBack() {
  router.back();
}

onMounted(() => {
  if (mapStore.lines.length === 0) {
    mapStore.loadLines();
  }
});
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center gap-gutter-sm">
      <button @click="goBack" aria-label="Retour" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <h1 class="font-headline text-headline-md text-on-primary leading-tight">Rechercher</h1>
    </header>

    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Search Bar -->
      <form role="search" class="w-full flex items-center bg-surface text-on-surface rounded-md border border-outline/20 shadow-sm px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary" @submit.prevent>
        <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
        <input v-model="searchQuery" type="search" aria-label="Rechercher une ligne ou un arrêt SOTRA" placeholder="Rechercher une ligne (ex. 19, Plateau…) ou un arrêt" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0" autofocus>
        <button type="submit" aria-label="Lancer la recherche" class="inline-flex items-center justify-center w-9 h-9 rounded bg-background text-primary hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </button>
      </form>

      <!-- Filter Tabs -->
      <div class="flex items-center gap-gutter-sm" role="group" aria-label="Filtrer par type">
        <button v-for="tab in [{ code: 'all', label: 'Tout' }, { code: 'line', label: 'Lignes' }, { code: 'stop', label: 'Arrêts' }]" :key="tab.code" type="button" @click="selectedType = tab.code as any" class="shrink-0 inline-flex items-center px-gutter-md min-h-[36px] rounded-full font-label text-label-sm transition-colors duration-state-change ease-state-change" :class="selectedType === tab.code ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface border border-outline/20 hover:border-secondary'">
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <!-- Results -->
      <div class="flex flex-col gap-gutter-sm">
        <div v-for="result in searchResults" :key="result.id" role="button" tabindex="0" @click="selectResult(result)" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center gap-gutter-md hover:border-secondary transition-colors duration-state-change ease-state-change cursor-pointer">
          <span v-if="result.type === 'line'" class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">{{ result.code }}</span>
          <span v-else class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-secondary text-on-secondary font-mono text-mono-md tabular-nums">{{ result.code }}</span>
          <div class="flex-1 min-w-0">
            <h3 class="font-title text-title-md text-on-surface">{{ result.name }}</h3>
            <p v-if="result.type === 'line'" class="font-body text-body-sm text-on-surface/80 truncate">{{ result.description || 'Ligne SOTRA' }}</p>
            <p v-else class="font-body text-body-sm text-on-surface/80 truncate">{{ result.lineName }} · {{ result.direction === 'retour' ? 'Retour' : 'Aller' }}</p>
          </div>
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
        </div>

        <div v-if="searchQuery && searchResults.length === 0" class="text-center py-gutter-xl">
          <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">search_off</span>
          <p class="font-body text-body-md text-on-surface/70 mt-gutter-sm">Aucun résultat trouvé</p>
        </div>

        <div v-if="!searchQuery" class="text-center py-gutter-xl">
          <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">search</span>
          <p class="font-body text-body-md text-on-surface/70 mt-gutter-sm">Commencez à taper pour rechercher</p>
        </div>
      </div>
    </main>

    <BottomNav />
  </div>
</template>