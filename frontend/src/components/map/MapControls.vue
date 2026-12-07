<script setup lang="ts">
import { useMapStore } from '@/stores/map';

interface Props {
  followUser: boolean;
  showVehicles: boolean;
  showStops: boolean;
}

interface Emits {
  'toggle-follow': [];
  'toggle-vehicles': [];
  'toggle-stops': [];
  'toggle-lines': [];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const mapStore = useMapStore();

function zoomIn() {
  mapStore.setZoom(mapStore.zoom + 1, { animate: true });
}

function zoomOut() {
  mapStore.setZoom(mapStore.zoom - 1, { animate: true });
}
</script>

<template>
  <div class="map-controls">
    <!-- Top right controls -->
    <div class="control-group top-right">
      <button 
        class="btn btn-icon btn-secondary"
        :class="{ active: props.followUser }"
        @click="emit('toggle-follow')"
        aria-label="Centrer sur ma position"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2"></path>
        </svg>
      </button>
      
      <button 
        class="btn btn-icon btn-secondary"
        :class="{ active: props.showVehicles }"
        @click="emit('toggle-vehicles')"
        aria-label="Afficher/Masquer les bus"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="8" width="20" height="12" rx="2"></rect>
          <circle cx="6" cy="20" r="2"></circle>
          <circle cx="18" cy="20" r="2"></circle>
        </svg>
      </button>
      
      <button 
        class="btn btn-icon btn-secondary"
        :class="{ active: props.showStops }"
        @click="emit('toggle-stops')"
        aria-label="Afficher/Masquer les arrêts"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      </button>
    </div>
    
    <!-- Bottom left - Lines button -->
    <div class="control-group bottom-left">
      <button 
        class="btn btn-primary"
        @click="emit('toggle-lines')"
        aria-label="Voir les lignes"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          <path d="M21 3v7h-7"></path>
        </svg>
        <span>Lignes</span>
      </button>
    </div>
    
    <!-- Zoom controls -->
    <div class="control-group bottom-right zoom-controls">
      <button 
        class="btn btn-icon btn-secondary"
        @click="zoomIn"
        aria-label="Zoom avant"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          <line x1="11" y1="8" x2="11" y2="14"></line>
          <line x1="8" y1="11" x2="14" y2="11"></line>
        </svg>
      </button>
      <button 
        class="btn btn-icon btn-secondary"
        @click="zoomOut"
        aria-label="Zoom arrière"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          <line x1="8" y1="11" x2="14" y2="11"></line>
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.map-controls {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 20;
  padding: var(--spacing-md);
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  pointer-events: auto;
}

.control-group.top-right {
  position: absolute;
  top: 0;
  right: 0;
  flex-direction: column;
}

.control-group.bottom-left {
  position: absolute;
  bottom: calc(var(--bottom-nav-height) + var(--spacing-md));
  left: 0;
}

.control-group.bottom-right {
  position: absolute;
  bottom: calc(var(--bottom-nav-height) + var(--spacing-md));
  right: 0;
}

.zoom-controls {
  flex-direction: column;
}

@media (min-width: 768px) {
  .control-group.bottom-left {
    bottom: var(--spacing-md);
  }
  
  .control-group.bottom-right {
    bottom: var(--spacing-md);
  }
}
</style>