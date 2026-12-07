<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();

const settings = ref({
  showVehicles: true,
  showStops: false,
  followUser: false,
  highAccuracy: true,
  sharePosition: true,
});

function goBack() {
  router.back();
}
</script>

<template>
  <div class="settings-view">
    <header class="settings-header">
      <button class="btn btn-ghost" @click="goBack">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"></path>
        </svg>
      </button>
      <h1>Paramètres</h1>
    </header>
    
    <div class="settings-content">
      <div class="settings-section">
        <h3 class="section-title">Carte</h3>
        <div class="setting-item">
          <span>Afficher les bus</span>
          <input type="checkbox" v-model="settings.showVehicles" class="toggle" />
        </div>
        <div class="setting-item">
          <span>Afficher les arrêts</span>
          <input type="checkbox" v-model="settings.showStops" class="toggle" />
        </div>
        <div class="setting-item">
          <span>Centrer sur ma position</span>
          <input type="checkbox" v-model="settings.followUser" class="toggle" />
        </div>
      </div>
      
      <div class="settings-section">
        <h3 class="section-title">Géolocalisation</h3>
        <div class="setting-item">
          <span>Haute précision</span>
          <input type="checkbox" v-model="settings.highAccuracy" class="toggle" />
        </div>
        <div class="setting-item">
          <span>Partager ma position anonymement</span>
          <input type="checkbox" v-model="settings.sharePosition" class="toggle" />
        </div>
      </div>
      
      <div class="settings-section">
        <h3 class="section-title">À propos</h3>
        <div class="setting-item info">
          <span>Version</span>
          <span class="text-muted">1.0.0 (MVP)</span>
        </div>
        <div class="setting-item info">
          <span>Backend</span>
          <span class="text-muted">NestJS + PostgreSQL</span>
        </div>
      </div>
    </div>
    
    <BottomNav />
  </div>
</template>

<style scoped>
.settings-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: var(--bottom-nav-height);
}

.settings-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.settings-header h1 {
  font-size: 1.125rem;
  font-weight: 600;
}

.settings-content {
  flex: 1;
  padding: var(--spacing-md);
}

.settings-section {
  margin-bottom: var(--spacing-lg);
}

.section-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  margin-bottom: var(--spacing-sm);
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  margin-bottom: var(--spacing-xs);
}

.setting-item.info {
  cursor: default;
}

.toggle {
  width: 44px;
  height: 24px;
  appearance: none;
  background: var(--color-border);
  border-radius: var(--radius-full);
  position: relative;
  cursor: pointer;
  transition: background var(--transition-fast);
}

.toggle:checked {
  background: var(--color-primary);
}

.toggle::before {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  background: white;
  border-radius: 50%;
  transition: transform var(--transition-fast);
}

.toggle:checked::before {
  transform: translateX(20px);
}
</style>