<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useMapStore } from '@/stores/map';
import { useSocket } from '@/composables/useSocket';
import BottomNav from '@/components/layout/BottomNav.vue';
import { sharingApi } from '@/services/api';
import type { SharingSession } from '@/types/api';

const router = useRouter();
const mapStore = useMapStore();
const { socket, connect, on, off, isConnected } = useSocket();

// Search state
const searchQuery = ref('');

// Active sessions state
const activeSessions = ref<SharingSession[]>([]);
const sessionsLoading = ref(false);
const sessionsError = ref<string | null>(null);

// Map state
const mapRef = ref<HTMLElement | null>(null);
const hasMap = ref(false);

// Line colors cache
const lineColors: Record<string, string> = {};

function getLineColor(lineId: string): string {
  if (!lineColors[lineId]) {
    const line = mapStore.lines.find((l) => l.id === lineId);
    lineColors[lineId] = line?.color || '#123C43';
  }
  return lineColors[lineId] || '#123C43';
}

// Filter sessions by bus number (plateNumber) or line code
const filteredSessions = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  if (!query) return activeSessions.value;
  
  return activeSessions.value.filter(session => {
    const busNumber = session.vehicle?.plateNumber?.toLowerCase() || '';
    const lineCode = session.line?.code?.toLowerCase() || '';
    const lineName = session.line?.name?.toLowerCase() || '';
    
    return (
      busNumber.includes(query) ||
      lineCode.includes(query) ||
      lineName.includes(query)
    );
  });
});

// Group sessions by line for better display
const sessionsByLine = computed(() => {
  const grouped: Record<string, SharingSession[]> = {};
  
  filteredSessions.value.forEach(session => {
    const lineCode = session.line?.code || 'Inconnu';
    if (!grouped[lineCode]) {
      grouped[lineCode] = [];
    }
    grouped[lineCode].push(session);
  });
  
  return grouped;
});

// Load all active sessions
async function loadActiveSessions() {
  sessionsLoading.value = true;
  sessionsError.value = null;
  
  try {
    const response = await sharingApi.getAllActive();
    const data = response.data.data || response.data;
    activeSessions.value = data;
  } catch (error) {
    console.error('Failed to load active sessions:', error);
    sessionsError.value = 'Impossible de charger les sessions actives';
    activeSessions.value = [];
  } finally {
    sessionsLoading.value = false;
  }
}

// Navigate to track a specific session
function trackSession(session: SharingSession) {
  // Use sessionToken for the URL (public token)
  router.push({ name: 'track-session', params: { token: session.sessionToken } });
}

// Connect WebSocket for real-time updates
function setupWebSocketListeners() {
  // New sessions
  on('sharing.new_session', (newSession: SharingSession) => {
    if (!activeSessions.value.some(s => s.id === newSession.id)) {
      activeSessions.value = [newSession, ...activeSessions.value];
    }
  });

  // Stopped sessions
  on('sharing.session.stopped', (stoppedSession: any) => {
    activeSessions.value = activeSessions.value.filter(
      s => s.id !== stoppedSession.id && s.id !== stoppedSession.sessionId
    );
  });
}

onMounted(async () => {
  // Load lines for line colors
  if (mapStore.lines.length === 0) {
    await mapStore.loadLines();
  }
  
  // Connect to WebSocket
  connect('');
  
  // Load active sessions
  await loadActiveSessions();
  
  // Setup WebSocket listeners
  setupWebSocketListeners();
});

onUnmounted(() => {
  off('sharing.new_session');
  off('sharing.session.stopped');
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
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Sessions actives</h1>
        <span class="font-label text-label-sm text-on-primary/80">Recherchez un bus</span>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-gutter-lg overflow-y-auto">
      <!-- Search -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <form role="search" class="w-full flex items-center bg-background text-on-surface rounded border border-outline/25 px-gutter-md min-h-[48px] gap-gutter-sm focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary">
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">search</span>
          <input 
            v-model="searchQuery" 
            type="search" 
            aria-label="Rechercher un bus par numéro ou ligne" 
            placeholder="Numéro de bus (ex. 721-A)"
            class="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface/60 focus:ring-0"
            autofocus
          >
        </form>
        
        <!-- Loading state -->
        <div v-if="sessionsLoading" class="flex items-center justify-center py-gutter-lg">
          <span class="material-symbols-outlined text-[24px] text-primary animate-spin" aria-hidden="true">sync</span>
          <span class="font-body text-body-sm text-on-surface/80 ml-gutter-sm">Chargement des sessions...</span>
        </div>
        
        <!-- Error state -->
        <div v-else-if="sessionsError" class="flex items-center justify-center py-gutter-lg">
          <span class="material-symbols-outlined text-[24px] text-error" aria-hidden="true">error</span>
          <span class="font-body text-body-sm text-error ml-gutter-sm">{{ sessionsError }}</span>
        </div>
        
        <!-- Empty state -->
        <div v-else-if="filteredSessions.length === 0" class="text-center py-gutter-lg">
          <span class="material-symbols-outlined text-[48px] text-on-surface/30" aria-hidden="true">directions_bus</span>
          <p class="font-body text-body-md text-on-surface/70 mt-gutter-sm">
            {{ searchQuery ? 'Aucun bus trouvé avec ce numéro' : 'Aucune session active pour le moment' }}
          </p>
        </div>
      </section>

      <!-- Active Sessions List -->
      <section v-if="filteredSessions.length > 0" class="flex-1 flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary px-gutter-md">Sessions en cours ({{ filteredSessions.length }})</h2>
        
        <div class="flex flex-col gap-gutter-sm">
          <!-- Grouped by line -->
          <div v-for="(sessions, lineCode) in sessionsByLine" :key="lineCode" class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-md shadow-sm">
            <div class="flex items-center gap-gutter-sm mb-gutter-sm">
              <span class="inline-flex items-center justify-center w-8 h-8 rounded bg-primary text-on-primary font-mono text-mono-sm" :style="{ backgroundColor: getLineColor(sessions[0]?.lineId) }">
                {{ lineCode }}
              </span>
              <h3 class="font-title text-title-sm text-on-surface">{{ sessions[0]?.line?.name || 'Ligne ' + lineCode }}</h3>
              <span class="font-body text-body-xs text-on-surface/60">({{ sessions.length }} bus)</span>
            </div>
            
            <div class="flex flex-col gap-gutter-xs">
              <button 
                v-for="session in sessions" 
                :key="session.id" 
                @click="trackSession(session)"
                class="w-full bg-background text-on-surface rounded border border-outline/15 p-gutter-sm flex items-center justify-between gap-gutter-sm hover:border-secondary transition-colors duration-state-change ease-state-change text-left"
              >
                <div class="flex items-center gap-gutter-sm">
                  <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">directions_bus</span>
                  <div class="flex flex-col">
                    <span class="font-title text-title-sm text-on-surface">{{ session.vehicle?.plateNumber || 'N/A' }}</span>
                    <span class="font-body text-body-xs text-on-surface/60">
                      {{ session.contributorName || 'Anonyme' }}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-gutter-xs">
                  <span v-if="isConnected" class="material-symbols-outlined text-success text-[16px]" aria-hidden="true">sensors</span>
                  <span v-else class="material-symbols-outlined text-on-surface/40 text-[16px]" aria-hidden="true">sensors_off</span>
                  <span class="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">chevron_right</span>
                </div>
              </button>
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
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>
