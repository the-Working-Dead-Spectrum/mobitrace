<script setup lang="ts">
import { onMounted } from 'vue';
import router from './router';
import { useAuthStore } from './stores/auth';
import { useMapStore } from './stores/map';
import { useSharingStore } from './stores/sharing';
import InstallPrompt from './components/pwa/InstallPrompt.vue';
import ActiveShareBanner from './components/sharing/ActiveShareBanner.vue';

const authStore = useAuthStore();
const mapStore = useMapStore();
const sharingStore = useSharingStore();

onMounted(async () => {
  // Initialize auth (check for existing session)
  await authStore.init();
  
  // Restore sharing session if exists
  await sharingStore.restoreSession();
});

// Global keyboard shortcuts for PWA
const handleKeyDown = (e: KeyboardEvent) => {
  // Ctrl/Cmd + K for search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    router.push('/search');
  }
};

document.addEventListener('keydown', handleKeyDown);
</script>

<template>
  <div class="app">
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    <ActiveShareBanner />
    <InstallPrompt />
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>