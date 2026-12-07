<script setup lang="ts">
import { ref, computed } from 'vue';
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
  const results: any[] = [];
  
  // Search lines
  if (selectedType.value === 'all' || selectedType.value === 'line') {
    mapStore.lines.forEach(line => {
      if (line.code.toLowerCase().includes(query) || line.name.toLowerCase().includes(query)) {
        results.push({ type: 'line', ...line });
      }
    });
  }
  
  return results;
});

function selectResult(result: any) {
  if (result.type === 'line') {
    router.push({ name: 'line-detail', params: { lineId: result.id } });
  }
}

function goBack() {
  router.back();
}
</script>

<template>
  <div class="search-view">
    <header class="search-header">
      <button class="btn btn-ghost" @click="goBack">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"></path>
        </svg>
      </button>
      <input
        type="search"
        v-model="searchQuery"
        class="search-input"
        placeholder="Rechercher une ligne, un arrêt..."
        autofocus
      />
    </header>
    
    <div class="search-content">
      <div class="filter-tabs">
        <button 
          class="filter-tab"
          :class="{ active: selectedType === 'all' }"
          @click="selectedType = 'all'"
        >
          Tout
        </button>
        <button 
          class="filter-tab"
          :class="{ active: selectedType === 'line' }"
          @click="selectedType = 'line'"
        >
          Lignes
        </button>
        <button 
          class="filter-tab"
          :class="{ active: selectedType === 'stop' }"
          @click="selectedType = 'stop'"
        >
          Arrêts
        </button>
      </div>
      
      <div class="results-list">
        <div 
          v-for="result in searchResults" 
          :key="result.id"
          class="result-item"
          @click="selectResult(result)"
        >
          <div class="result-icon" :style="{ backgroundColor: result.color || '#FF6B35' }">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="none">
              <rect x="2" y="8" width="20" height="12" rx="2"></rect>
            </svg>
          </div>
          <div class="result-info">
            <div class="result-title">{{ result.code }} - {{ result.name }}</div>
            <div class="result-subtitle">{{ result.description || 'Ligne SOTRA' }}</div>
          </div>
        </div>
        
        <div v-if="searchQuery && searchResults.length === 0" class="empty-state">
          <p class="text-muted">Aucun résultat trouvé</p>
        </div>
        
        <div v-if="!searchQuery" class="empty-state">
          <p class="text-muted">Commencez à taper pour rechercher</p>
        </div>
      </div>
    </div>
    
    <BottomNav />
  </div>
</template>

<style scoped>
.search-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: var(--bottom-nav-height);
}

.search-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.search-input {
  flex: 1;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: 1rem;
  outline: none;
}

.search-input:focus {
  border-color: var(--color-primary);
}

.search-content {
  flex: 1;
  padding: var(--spacing-md);
}

.filter-tabs {
  display: flex;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.filter-tab {
  padding: var(--spacing-xs) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  cursor: pointer;
  font-size: 0.875rem;
  transition: all var(--transition-fast);
}

.filter-tab.active {
  background: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.result-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.result-item:active {
  background: var(--color-surface-hover);
}

.result-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.result-info {
  flex: 1;
  min-width: 0;
}

.result-title {
  font-weight: 500;
  font-size: 0.9375rem;
}

.result-subtitle {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.empty-state {
  text-align: center;
  padding: var(--spacing-xl);
}
</style>