<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Line } from '@/types/api';

interface Props {
  lines: Line[];
  selectedLine: Line | null;
}

interface Emits {
  select: [line: Line];
  close: [];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const searchQuery = ref('');

const filteredLines = computed(() => {
  if (!searchQuery.value) return props.lines;
  const query = searchQuery.value.toLowerCase();
  return props.lines.filter(line => 
    line.code.toLowerCase().includes(query) ||
    line.name.toLowerCase().includes(query)
  );
});

function handleSelect(line: Line) {
  emit('select', line);
}
</script>

<template>
  <div class="line-list-sheet bottom-sheet animate-slide-up">
    <div class="bottom-sheet-handle" />
    
    <div class="bottom-sheet-header">
      <h2 class="font-semibold">Lignes SOTRA</h2>
      <button class="btn btn-ghost btn-sm" @click="emit('close')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    
    <div class="bottom-sheet-body">
      <div class="form-group" style="margin-bottom: var(--spacing-md);">
        <input
          type="search"
          v-model="searchQuery"
          class="form-input"
          placeholder="Rechercher une ligne..."
          @keydown.enter="() => {}"
        />
      </div>
      
      <div class="line-list" style="max-height: 50vh; overflow-y: auto;">
        <div 
          v-for="line in filteredLines" 
          :key="line.id"
          class="line-item"
          :class="{ selected: props.selectedLine?.id === line.id }"
          @click="handleSelect(line)"
        >
          <div class="line-color" :style="{ backgroundColor: line.color }"></div>
          <div class="line-info">
            <div class="line-code">{{ line.code }}</div>
            <div class="line-name">{{ line.name }}</div>
          </div>
          <div v-if="props.selectedLine?.id === line.id" class="selected-indicator">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>
        
        <div v-if="filteredLines.length === 0" class="empty-state">
          <p class="text-muted">Aucune ligne trouvée</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.line-list-sheet {
  max-height: 70vh;
}

.line-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
  transition: background var(--transition-fast);
}

.line-item:active {
  background: var(--color-surface-hover);
}

.line-item.selected {
  background: rgba(255, 107, 53, 0.1);
}

.line-color {
  width: 12px;
  height: 12px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.line-info {
  flex: 1;
  min-width: 0;
}

.line-code {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-primary);
  text-transform: uppercase;
}

.line-name {
  font-size: 0.875rem;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.selected-indicator {
  color: var(--color-primary);
  flex-shrink: 0;
}

.empty-state {
  padding: var(--spacing-xl);
  text-align: center;
}
</style>