<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import { useSocket } from '@/composables/useSocket';
import BottomNav from '@/components/layout/BottomNav.vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const router = useRouter();
const mapStore = useMapStore();
const { socket, connect, on, off, joinLine, leaveLine, isConnected } = useSocket();

const searchQuery = ref('');
const selectedLineId = ref<string | null>(null);
const selectedLineCode = ref<string>('');
const selectedLineName = ref<string>('');
const hasSelectedLine = ref(false);

const mapRef = ref<HTMLElement | null>(null);
const mapInstance = ref<maplibregl.Map | null>(null);
const busMarkers = ref<Map<string, maplibregl.Marker>>(new Map());

const lineColors: Record<string, string> = {};

const filteredLines = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (q.length === 0) return mapStore.lines;
  return mapStore.lines.filter(
    (l) => l.code.toLowerCase().includes(q) || l.name.toLowerCase().includes(q),
  );
});

const activeBuses = computed(() => {
  if (!selectedLineId.value) return [];
  return mapStore.vehicles.filter((v) => v.lineId === selectedLineId.value);
});

function getLineColor(code: string): string {
  if (!lineColors[code]) {
    const line = mapStore.lines.find((l) => l.code === code);
    lineColors[code] = line?.color || '#123C43';
  }
  return lineColors[code] || '#123C43';
}

async function selectLine(code: string) {
  const line = mapStore.lines.find((l) => l.code === code);
  if (!line) return;

  // Leave previous line room
  if (selectedLineId.value) {
    leaveLine(selectedLineId.value);
    busMarkers.value.forEach((marker) => marker.remove());
    busMarkers.value.clear();
  }

  selectedLineId.value = line.id;
  selectedLineCode.value = line.code;
  selectedLineName.value = line.name;
  hasSelectedLine.value = true;

  // Load active sessions for this line (only vehicles with active sharing)
  mapStore.loadActiveSessions(line.id);

  // Join new line room for real-time position updates
  joinLine(line.id);

  // Listen for real-time position updates on this line
  on('bus.position.updated', (data: any) => {
    if (data.lineId === line.id && data.latitude && data.longitude) {
      updateVehiclePosition(data.vehicleId, {
        latitude: data.latitude,
        longitude: data.longitude,
        speed: data.speed,
      });
    }
  });

  // Initialize map if needed
  if (!mapInstance.value) {
    initializeMap();
  }

  updateBusMarkers();

  if (mapInstance.value) {
    mapInstance.value.flyTo({ center: [-4.006, 5.348], zoom: 12, duration: 1000 });
  }
}

function initializeMap() {
  if (!mapRef.value || mapInstance.value) return;

  mapInstance.value = new maplibregl.Map({
    container: mapRef.value,
    style: {
      version: 8,
      glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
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
    zoom: 12,
  });

  mapInstance.value.addControl(new maplibregl.NavigationControl(), 'top-right');
}

function updateBusMarkers() {
  if (!mapInstance.value) return;

  activeBuses.value.forEach((bus) => {
    const position = mapStore.vehiclePositions.get(bus.id);
    if (!position) return;

    const key = bus.id;
    const color = getLineColor(bus.line?.code || selectedLineCode.value);

    if (busMarkers.value.has(key)) {
      busMarkers.value.get(key)!.setLngLat([position.longitude, position.latitude]);
    } else {
      const el = document.createElement('div');
      el.style.width = '24px';
      el.style.height = '24px';
      el.style.backgroundColor = color;
      el.style.borderRadius = '50%';
      el.style.border = '3px solid white';
      el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.innerHTML = '<span style="color:white;font-weight:bold;font-size:10px">B</span>';
      el.title = `${bus.line?.code} - ${bus.plateNumber}`;

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([position.longitude, position.latitude])
        .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(
          `<strong>${bus.line?.code}</strong><br>${bus.plateNumber}<br>${position.speed ? position.speed.toFixed(1) + ' km/h' : ''}`
        ))
        .addTo(mapInstance.value);

      busMarkers.value.set(key, marker);
    }
  });
}

function centerOnBus(vehicleId: string) {
  const position = mapStore.vehiclePositions.get(vehicleId);
  if (!position || !mapInstance.value) return;
  mapInstance.value.flyTo({ center: [position.longitude, position.latitude], zoom: 16, duration: 800 });
}

function updateVehiclePosition(vehicleId: string, position: { latitude: number; longitude: number; speed?: number }) {
  if (!mapInstance.value) return;

  const bus = mapStore.vehicles.find((v) => v.id === vehicleId);
  if (!bus || bus.lineId !== selectedLineId.value) return;

  const key = vehicleId;
  const color = getLineColor(bus.line?.code || selectedLineCode.value);

  if (busMarkers.value.has(key)) {
    busMarkers.value.get(key)!.setLngLat([position.longitude, position.latitude]);
    const popup = busMarkers.value.get(key)!.getPopup();
    if (popup) {
      popup.setHTML(
        `<strong>${bus.line?.code}</strong><br>${bus.plateNumber}<br>${position.speed ? position.speed.toFixed(1) + ' km/h' : ''}`
      );
    }
  } else {
    const el = document.createElement('div');
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.backgroundColor = color;
    el.style.borderRadius = '50%';
    el.style.border = '3px solid white';
    el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.innerHTML = '<span style="color:white;font-weight:bold;font-size:10px">B</span>';
    el.title = `${bus.line?.code} - ${bus.plateNumber}`;

    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([position.longitude, position.latitude])
      .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(
        `<strong>${bus.line?.code}</strong><br>${bus.plateNumber}<br>${position.speed ? position.speed.toFixed(1) + ' km/h' : ''}`
      ))
      .addTo(mapInstance.value);

    busMarkers.value.set(key, marker);
  }

  if (mapInstance.value) {
    mapInstance.value.flyTo({ center: [position.longitude, position.latitude], zoom: 15, duration: 800 });
  }
}

function formatTime(dateStr: string | undefined): string {
  if (!dateStr) return '--';
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

onMounted(() => {
  if (mapStore.lines.length === 0) {
    mapStore.loadLines();
  }
});

onUnmounted(() => {
  if (selectedLineId.value) {
    leaveLine(selectedLineId.value);
  }
  off('bus.position.updated');
  busMarkers.value.forEach((marker) => marker.remove());
  busMarkers.value.clear();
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
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Position des bus</h1>
        <span class="font-label text-label-sm text-on-primary/80">Choisissez une ligne SOTRA</span>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Line Selection -->
      <section v-if="!hasSelectedLine" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Ligne SOTRA</h2>

        <form role="search" class="w-full flex items-center bg-surface text-on-surface rounded-md border border-outline/20 shadow-sm px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary">
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
          <input v-model="searchQuery" type="search" aria-label="Rechercher une ligne SOTRA" placeholder="Numéro de ligne (ex. 19, 44…)" class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0" autofocus>
        </form>

        <ul role="listbox" aria-label="Lignes disponibles" class="bg-surface text-on-surface rounded border border-outline/15 divide-y divide-outline/10 overflow-hidden max-h-[40vh]">
          <li v-for="line in filteredLines" :key="line.id" role="option" @click="selectLine(line.code)" class="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer hover:bg-background transition-colors duration-state-change ease-state-change" :class="{ 'bg-background': selectedLineCode === line.code }">
            <div class="flex items-center gap-gutter-md">
              <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">{{ line.code }}</span>
              <div class="flex-1 min-w-0">
                <h3 class="font-title text-title-md text-on-surface">{{ line.name }}</h3>
                <p class="font-body text-body-sm text-on-surface/80">{{ line.vehicles?.length || 0 }} véhicule(s)</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
          </li>
        </ul>

        <div v-if="searchQuery && filteredLines.length === 0" class="text-center py-gutter-xl">
          <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">search_off</span>
          <p class="font-body text-body-md text-on-surface/70 mt-gutter-sm">Aucune ligne trouvée</p>
        </div>
        <div v-if="!searchQuery" class="text-center py-gutter-xl">
          <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">directions_bus</span>
          <p class="font-body text-body-md text-on-surface/70 mt-gutter-sm">Tapez un numéro de ligne pour voir ses bus</p>
        </div>
      </section>

      <!-- Live Tracking View -->
      <section v-if="hasSelectedLine" class="flex flex-col gap-gutter-md">
        <!-- Line Header -->
        <div class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex items-center justify-between gap-gutter-md">
          <div class="flex items-center gap-gutter-sm">
            <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-secondary text-on-secondary font-mono text-mono-md tabular-nums">
              {{ selectedLineCode }}
            </span>
            <div class="flex flex-col">
              <h2 class="font-title text-title-md text-on-surface">{{ selectedLineName }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">{{ activeBuses.length }} session{{ activeBuses.length > 1 ? 's' : '' }} active{{ activeBuses.length > 1 ? 's' : '' }}</p>
            </div>
          </div>
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="isConnected ? 'bg-success text-on-success' : 'bg-background text-on-background'">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ isConnected ? 'sensors' : 'sensors_off' }}</span>
            <span class="font-label text-label-sm">{{ isConnected ? 'Temps réel' : 'Dernière connue' }}</span>
          </span>
        </div>

        <!-- Map -->
        <div ref="mapRef" class="w-full h-[200px] bg-background rounded-lg border border-outline/20 shadow-sm"></div>

        <!-- Bus List -->
        <div class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-sm text-primary uppercase">Sessions actives</h3>
          <div v-if="activeBuses.length === 0" class="text-center py-gutter-lg">
            <span class="material-symbols-outlined text-[32px] text-on-surface/30" aria-hidden="true">sensors_off</span>
            <p class="font-body text-body-sm text-on-surface/70 mt-gutter-sm">Aucune session active sur cette ligne pour l'instant</p>
          </div>
          <div v-else class="flex flex-col gap-gutter-sm">
            <div v-for="bus in activeBuses" :key="bus.id" class="bg-background rounded-md p-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer hover:bg-background transition-colors duration-state-change ease-state-change" @click="centerOnBus(bus.id)">
              <div class="flex items-center gap-gutter-sm">
                <span class="inline-flex items-center justify-center min-w-[32px] h-8 px-gutter-xs rounded bg-primary text-on-primary font-mono text-mono-sm tabular-nums">
                  {{ bus.line?.code }}
                </span>
                <div class="flex-1 min-w-0">
                  <h4 class="font-title text-title-sm text-on-surface">{{ bus.plateNumber }}</h4>
                  <p class="font-body text-body-xs text-on-surface/70">{{ bus.line?.name }}</p>
                </div>
              </div>
              <div class="flex items-center gap-gutter-xs">
                <span v-if="mapStore.vehiclePositions.get(bus.id)" class="material-symbols-outlined text-success text-[16px]" aria-hidden="true">sensors</span>
                <span v-else class="material-symbols-outlined text-on-surface/40 text-[16px]" aria-hidden="true">sensors_off</span>
                <span class="font-mono text-mono-xs text-on-surface/60 tabular-nums">
                  {{ mapStore.vehiclePositions.get(bus.id)?.speed ? mapStore.vehiclePositions.get(bus.id)!.speed.toFixed(0) + ' km/h' : '--' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>

<style scoped>
</style>