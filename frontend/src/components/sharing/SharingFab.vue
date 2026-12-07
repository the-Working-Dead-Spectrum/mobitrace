<script setup lang="ts">
interface Emits {
  click: [];
}

defineEmits<Emits>();
</script>

<template>
  <button class="sharing-fab" @click="$emit('click')" aria-label="Partager ma position">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2v10m0 0l-4-4m4 4l4-4"></path>
      <path d="M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"></path>
    </svg>
    <span>Partager</span>
  </button>
</template>

<style scoped>
.sharing-fab {
  position: fixed;
  bottom: calc(var(--bottom-nav-height) + var(--spacing-lg));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-lg);
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-full);
  font-weight: 600;
  font-size: 0.875rem;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  z-index: 40;
  transition: all var(--transition-fast);
  touch-action: manipulation;
}

.sharing-fab:active {
  transform: translateX(-50%) scale(0.95);
}

@media (min-width: 768px) {
  .sharing-fab {
    bottom: var(--spacing-lg);
    right: var(--spacing-lg);
    left: auto;
    transform: none;
  }
  
  .sharing-fab:active {
    transform: scale(0.95);
  }
}
</style>