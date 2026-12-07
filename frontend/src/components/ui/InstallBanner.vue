<script setup lang="ts">
interface Emits {
  dismiss: [];
}

const emit = defineEmits<Emits>();

async function install() {
  const event = (window as any).deferredPrompt;
  if (event) {
    event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === 'accepted') {
      console.log('PWA installed');
    }
    (window as any).deferredPrompt = null;
    emit('dismiss');
  }
}
</script>

<template>
  <div class="install-banner">
    <div class="install-content">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      <span>Installez MobiTrace sur votre téléphone</span>
    </div>
    <div class="install-actions">
      <button @click="emit('dismiss')">Plus tard</button>
      <button @click="install">Installer</button>
    </div>
  </div>
</template>

<style scoped>
.install-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.install-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.install-actions button:first-child {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.install-actions button:last-child {
  background: white;
  color: var(--color-primary);
  font-weight: 600;
}
</style>