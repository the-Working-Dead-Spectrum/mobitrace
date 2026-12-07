<script setup lang="ts">
import { ref } from 'vue';
import { useMapStore } from '@/stores/map';
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();
const mapStore = useMapStore();

const settings = ref({
  showVehicles: mapStore.showVehicles,
  showStops: mapStore.showStops,
  followUser: mapStore.followUser,
  highAccuracy: true,
  sharePosition: true,
});

function goBack() {
  router.back();
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <button @click="goBack" aria-label="Retour" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <h1 class="font-headline text-headline-md text-on-primary leading-tight">Paramètres</h1>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Map Settings -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Carte</h2>
        <div class="flex flex-col gap-gutter-sm">
          <label class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-body text-body-sm text-on-surface">Afficher les bus</span>
            </div>
            <input type="checkbox" v-model="settings.showVehicles" class="w-5 h-5 rounded-sm border-outline/40 text-secondary focus:ring-secondary">
          </label>
          <label class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-body text-body-sm text-on-surface">Afficher les arrêts</span>
            </div>
            <input type="checkbox" v-model="settings.showStops" class="w-5 h-5 rounded-sm border-outline/40 text-secondary focus:ring-secondary">
          </label>
          <label class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-body text-body-sm text-on-surface">Centrer sur ma position</span>
            </div>
            <input type="checkbox" v-model="settings.followUser" class="w-5 h-5 rounded-sm border-outline/40 text-secondary focus:ring-secondary">
          </label>
        </div>
      </section>

      <!-- Geolocation Settings -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Géolocalisation</h2>
        <div class="flex flex-col gap-gutter-sm">
          <label class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-body text-body-sm text-on-surface">Haute précision</span>
            </div>
            <input type="checkbox" v-model="settings.highAccuracy" class="w-5 h-5 rounded-sm border-outline/40 text-secondary focus:ring-secondary">
          </label>
          <label class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-body text-body-sm text-on-surface">Partager ma position anonymement</span>
            </div>
            <input type="checkbox" v-model="settings.sharePosition" class="w-5 h-5 rounded-sm border-outline/40 text-secondary focus:ring-secondary">
          </label>
        </div>
      </section>

      <!-- About Section -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">À propos</h2>
        <div class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
          <div class="flex flex-col gap-0.5">
            <span class="font-body text-body-sm text-on-surface">Version</span>
            <span class="font-mono text-mono-sm text-primary tabular-nums">1.0.0 (MVP)</span>
          </div>
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
        </div>
        <div class="flex items-center justify-between px-gutter-md py-gutter-sm rounded-md bg-background cursor-pointer hover:bg-surface transition-colors duration-state-change ease-state-change">
          <div class="flex flex-col gap-0.5">
            <span class="font-body text-body-sm text-on-surface">Backend</span>
            <span class="font-mono text-mono-sm text-primary tabular-nums">NestJS + PostgreSQL</span>
          </div>
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
        </div>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>