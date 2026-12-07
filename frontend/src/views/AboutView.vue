<script setup lang="ts">
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();

function goBack() {
  router.back();
}
</script>

<template>
  <div class="about-view">
    <header class="about-header">
      <button class="btn btn-ghost" @click="goBack">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"></path>
        </svg>
      </button>
      <h1>À propos</h1>
    </header>
    
    <div class="about-content">
      <div class="logo-section">
        <div class="logo">
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="2" y="8" width="20" height="12" rx="2"></rect>
            <circle cx="6" cy="20" r="2"></circle>
            <circle cx="18" cy="20" r="2"></circle>
            <path d="M2 12h20"></path>
            <path d="M7 8v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"></path>
          </svg>
        </div>
        <h2 class="font-bold">MobiTrace</h2>
        <p class="text-sm text-muted">Suivi temps réel des bus SOTRA</p>
      </div>
      
      <div class="card">
        <div class="card-body">
          <h3 class="font-semibold">Notre mission</h3>
          <p class="text-sm text-secondary" style="margin-top: var(--spacing-sm);">
            MobiTrace permet aux utilisateurs de suivre en temps réel les bus SOTRA 
            à Abidjan grâce au partage GPS volontaire des passagers.
          </p>
        </div>
      </div>
      
      <div class="card">
        <div class="card-body">
          <h3 class="font-semibold">Fonctionnalités</h3>
          <ul class="feature-list">
            <li>Carte interactive des lignes SOTRA</li>
            <li>Position en temps réel des bus</li>
            <li>Partage GPS volontaire</li>
            <li>Détection automatique de fin de trajet</li>
            <li>Application PWA (fonctionne hors ligne)</li>
            <li>Aucun compte requis pour consulter</li>
          </ul>
        </div>
      </div>
      
      <div class="card">
        <div class="card-body">
          <h3 class="font-semibold">Technologies</h3>
          <div class="tech-grid">
            <span class="badge badge-neutral">Vue 3</span>
            <span class="badge badge-neutral">TypeScript</span>
            <span class="badge badge-neutral">Vite</span>
            <span class="badge badge-neutral">Pinia</span>
            <span class="badge badge-neutral">MapLibre</span>
            <span class="badge badge-neutral">NestJS</span>
            <span class="badge badge-neutral">PostgreSQL</span>
            <span class="badge badge-neutral">Redis</span>
          </div>
        </div>
      </div>
      
      <div class="card">
        <div class="card-body">
          <h3 class="font-semibold">Contact</h3>
          <p class="text-sm text-secondary">
            Pour toute question ou suggestion, contactez-nous.
          </p>
        </div>
      </div>
      
      <p class="text-xs text-muted text-center" style="margin-top: var(--spacing-lg);">
        © 2024 MobiTrace. Tous droits réservés.
      </p>
    </div>
    
    <BottomNav />
  </div>
</template>

<style scoped>
.about-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: var(--bottom-nav-height);
}

.about-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.about-header h1 {
  font-size: 1.125rem;
  font-weight: 600;
}

.about-content {
  flex: 1;
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.logo-section {
  text-align: center;
  padding: var(--spacing-lg);
}

.logo {
  color: var(--color-primary);
  margin-bottom: var(--spacing-md);
}

.logo-section h2 {
  font-size: 1.5rem;
  color: var(--color-primary);
}

.feature-list {
  list-style: none;
  padding: 0;
  margin: var(--spacing-sm) 0 0 0;
}

.feature-list li {
  padding: var(--spacing-xs) 0;
  padding-left: var(--spacing-md);
  position: relative;
}

.feature-list li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--color-success);
  font-weight: 600;
}

.tech-grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-sm);
}
</style>