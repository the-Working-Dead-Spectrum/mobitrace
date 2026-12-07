<script setup lang="ts">
import { computed } from 'vue';
import type { Vehicle, VehiclePosition } from '@/types/api';

interface Props {
  vehicle: Vehicle;
  position?: VehiclePosition;
}

interface Emits {
  close: [];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const speed = computed(() => props.position?.speed ? `${Math.round(props.position.speed)} km/h` : '--');
const lastUpdate = computed(() => {
  if (!props.position?.timestamp) return '--';
  const date = new Date(props.position.timestamp);
  const now = new Date();
  const diff = (now.getTime() - date.getTime()) / 1000;
  if (diff < 60) return 'À l\'instant';
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
  return `Il y a ${Math.floor(diff / 3600)} h`;
});
</script>

<template>
  <div class="vehicle-info-card bottom-sheet animate-slide-up">
    <div class="bottom-sheet-handle" />
    
    <div class="bottom-sheet-header">
      <div class="vehicle-header">
        <div class="vehicle-color" :style="{ backgroundColor: props.vehicle.line?.color || '#FF6B35' }"></div>
        <div>
          <h3 class="font-semibold">{{ props.vehicle.plateNumber }}</h3>
          <p class="text-sm text-muted">{{ props.vehicle.line?.name }}</p>
        </div>
      </div>
      <button class="btn btn-ghost btn-sm" @click="emit('close')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    
    <div class="bottom-sheet-body">
      <div class="info-grid">
        <div class="info-item">
          <span class="label text-sm text-muted">Type</span>
          <span class="value">{{ props.vehicle.type }}</span>
        </div>
        <div class="info-item">
          <span class="label text-sm text-muted">Capacité</span>
          <span class="value">{{ props.vehicle.capacity || '--' }} places</span>
        </div>
        <div class="info-item">
          <span class="label text-sm text-muted">Vitesse</span>
          <span class="value">{{ speed }}</span>
        </div>
        <div class="info-item">
          <span class="label text-sm text-muted">Dernière MAJ</span>
          <span class="value">{{ lastUpdate }}</span>
        </div>
        <div v-if="props.position" class="info-item">
          <span class="label text-sm text-muted">Précision</span>
          <span class="value">{{ Math.round(props.position.accuracy) }} m</span>
        </div>
      </div>
      
      <div class="actions" style="margin-top: var(--spacing-lg);">
        <button class="btn btn-primary btn-block">
          Suivre ce bus
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vehicle-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.vehicle-color {
  width: 12px;
  height: 32px;
  border-radius: var(--radius-sm);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-md);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.info-item .value {
  font-weight: 500;
}
</style>