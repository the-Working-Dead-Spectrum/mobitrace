<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();

const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const searchQuery = ref('');
const selectedLineFilter = ref('all');
const selectedBusId = ref<string | null>('4182');
const showSelectedCard = ref(true);

const buses = ref([
  { id: '4182', line: 'L19', direction: 'Cocody · Plateau', vehicle: 'Véhicule n° 4182 · Dir. Gare Sud', location: 'Dernière position : près de St Jean', time: 'il y a 2 min', status: 'Recoupé', icon: 'verified', badgeClass: 'bg-success text-on-success', lng: -3.98, lat: 5.35 },
  { id: '3904', line: 'L44', direction: 'Yopougon · Adjamé', vehicle: 'Véhicule n° 3904 · Dir. Adjamé Liberté', location: 'Dernière position : Carrefour Siporex', time: 'il y a 4 min', status: 'Récent', icon: 'schedule', badgeClass: 'bg-secondary text-on-secondary', lng: -4.02, lat: 5.34 },
  { id: '2115', line: 'L27', direction: 'Abobo · Plateau', vehicle: 'Véhicule n° 2115 · Dir. Plateau', location: 'Dernière position : Bd Nangui Abrogoua', time: 'il y a 11 min', status: 'Ancien', icon: 'history', badgeClass: 'bg-warning text-on-warning', lng: -4.01, lat: 5.37 },
  { id: '4209', line: 'L19', direction: 'Plateau · Cocody', vehicle: 'Véhicule n° 4209 · Dir. Angré', location: 'Dernière position : Pont HKB / Marcory', time: 'il y a 5 min', status: 'Récent', icon: 'schedule', badgeClass: 'bg-secondary text-on-secondary', lng: -3.97, lat: 5.32 },
]);

const lineFilters = ref([
  { code: 'all', label: 'Toutes (4)' },
  { code: 'L19', label: 'L19' },
  { code: 'L44', label: 'L44' },
  { code: 'L27', label: 'L27' },
  { code: 'L81', label: 'L81' },
]);

const selectedBus = computed(() => buses.value.find(b => b.id === selectedBusId.value));

const filteredBuses = computed(() => {
  if (selectedLineFilter.value === 'all') return buses.value;
  return buses.value.filter(b => b.line === selectedLineFilter.value);
});

const isEmptyLine = computed(() => selectedLineFilter.value === 'L81');

onMounted(() => {
  if (mapRef.value) {
    mapInstance.value = new maplibregl.Map({
      container: mapRef.value,
      style: {
        version: 8,
        sources: {
          'osm': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap',
          },
        },
        layers: [
          { id: 'osm', type: 'raster', source: 'osm', minzoom: 0, maxzoom: 19 },
        ],
      },
      center: [-4.0, 5.35],
      zoom: 12,
    });

    mapInstance.value.addControl(new maplibregl.NavigationControl(), 'top-right');

    // Add bus markers
    buses.value.forEach(bus => {
      const el = document.createElement('div');
      el.className = 'bus-marker';
      el.innerHTML = `<span class="bus-dot ${bus.status === 'Recoupé' ? 'bg-success' : bus.status === 'Ancien' ? 'bg-warning' : 'bg-secondary'}"></span><span class="bus-label">${bus.line}</span>`;
      el.style.cssText = 'display:flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 2px 4px rgba(0,0,0,0.15);';
      if (bus.id === selectedBusId.value) {
        el.style.backgroundColor = '#123C43';
        el.style.color = '#FFFFFF';
      } else {
        el.style.backgroundColor = '#FFFFFF';
        el.style.color = '#123C43';
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([bus.lng, bus.lat])
        .addTo(mapInstance.value!);

      el.addEventListener('click', () => selectBus(bus.id));
    });
  }
});

onUnmounted(() => {
  mapInstance.value?.remove();
});

function selectBus(id: string) {
  selectedBusId.value = id;
  showSelectedCard.value = true;
}

function selectLineFilter(code: string) {
  selectedLineFilter.value = code;
  if (code === 'L81') {
    showSelectedCard.value = false;
  } else {
    showSelectedCard.value = true;
    const firstBus = buses.value.find(b => b.line === code);
    if (firstBus) selectBus(firstBus.id);
    else if (buses.value.length > 0) selectBus(buses.value[0].id);
  }
}

function getStatusDotClass(status: string): string {
  const classes: Record<string, string> = {
    'Recoupé': 'bg-success',
    'Récent': 'bg-secondary',
    'Ancien': 'bg-warning',
    'Expiré': 'bg-danger',
  };
  return classes[status] || 'bg-secondary';
}

function handleSearch() {
  router.push('/search');
}

function startSharing() {
  router.push('/share');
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
      <div class="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs" role="group" aria-label="Filtrer par ligne pilote">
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
            <span class="font-label text-label-sm">{{ filteredBuses.length }} bus localisés</span>
          </span>
          <button type="button" aria-label="Recentrer la carte sur Abidjan" class="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface text-primary border border-outline/20 shadow-sm hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change">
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
              <span class="font-mono text-mono-md">{{ selectedBus.line }}</span>
            </span>
            <div>
              <h2 class="font-title text-title-md text-on-surface">{{ selectedBus.direction }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">{{ selectedBus.vehicle }}</p>
            </div>
          </div>
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="selectedBus.badgeClass">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ selectedBus.icon }}</span>
            <span class="font-label text-label-sm">{{ selectedBus.status }}</span>
          </span>
        </header>
        <div class="flex items-center justify-between pt-gutter-xs border-t border-outline/10">
          <p class="font-body text-body-sm text-on-surface/80">{{ selectedBus.location }}</p>
          <span class="font-mono text-mono-sm text-primary tabular-nums">{{ selectedBus.time }}</span>
        </div>
      </article>

      <!-- Empty State Card -->
      <article v-if="isEmptyLine" class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg flex flex-col gap-gutter-sm">
        <header>
          <h2 class="font-title text-title-md text-on-surface">Aucune position récente sur la ligne 81</h2>
          <p class="font-body text-body-sm text-on-surface/80">L'absence de bus visible ne signifie pas qu'aucun bus ne circule.</p>
        </header>
        <p class="font-body text-body-md text-on-surface">Vous voyagez sur cette ligne ? Partagez votre position pour informer les autres usagers.</p>
      </article>

      <!-- Primary CTA -->
      <button type="button" @click="startSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Je partage ma position dans le bus</span>
      </button>

      <!-- Recently Located Buses -->
      <section aria-label="Bus récemment localisés" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 class="font-title text-title-md text-primary">Bus localisés récemment</h2>
          <a href="#lignes" class="font-label text-label-sm text-primary underline underline-offset-4 hover:text-secondary">Toutes les lignes</a>
        </div>

        <div class="flex flex-col gap-gutter-sm">
          <div v-for="bus in filteredBuses" :key="bus.id" role="button" tabindex="0" @click="selectBus(bus.id)" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-md hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change cursor-pointer">
            <div class="flex items-center gap-gutter-md">
              <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">{{ bus.line }}</span>
              <div>
                <h3 class="font-title text-title-md text-on-surface">{{ bus.direction }}</h3>
                <p class="font-body text-body-sm text-on-surface/80">{{ bus.vehicle }} · {{ bus.status }} · {{ bus.time }}</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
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
.bus-marker {
  transform: translate(-50%, -50%);
}
.bus-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.bus-label {
  font-family: 'Spline Sans Mono', monospace;
  font-size: 12px;
  font-weight: 600;
}
</style>