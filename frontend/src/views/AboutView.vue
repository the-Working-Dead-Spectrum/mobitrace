<script setup lang="ts">
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();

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
      <h1 class="font-headline text-headline-md text-on-primary leading-tight">À propos</h1>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Logo Section -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm text-center">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary text-on-secondary font-mono text-mono-xl tabular-nums mb-gutter-md">
          <span class="material-symbols-outlined text-[28px]" aria-hidden="true">directions_bus</span>
        </div>
        <h2 class="font-title text-title-md text-on-surface">MobiTrace</h2>
        <p class="font-body text-body-sm text-on-surface/80">Suivi temps réel des bus SOTRA</p>
      </section>

      <!-- Mission -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Notre mission</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          MobiTrace permet aux utilisateurs de suivre en temps réel les bus SOTRA à Abidjan grâce au partage GPS volontaire des passagers.
        </p>
      </section>

      <!-- Features -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Fonctionnalités</h2>
        <ul class="flex flex-col gap-gutter-sm">
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Carte interactive des lignes SOTRA</span>
          </li>
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Position en temps réel des bus</span>
          </li>
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Partage GPS volontaire</span>
          </li>
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Détection automatique de fin de trajet</span>
          </li>
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Application PWA (fonctionne hors ligne)</span>
          </li>
          <li class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-success text-[18px]" aria-hidden="true">check</span>
            <span class="font-body text-body-sm text-on-surface">Aucun compte requis pour consulter</span>
          </li>
        </ul>
      </section>

      <!-- Technologies -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Technologies</h2>
        <div class="flex flex-wrap gap-gutter-xs">
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">Vue 3</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">TypeScript</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">Vite</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">Pinia</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">MapLibre</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">NestJS</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">PostgreSQL</span>
          <span class="px-gutter-sm py-gutter-xs rounded bg-background text-primary font-mono text-mono-sm border border-outline/20">Redis</span>
        </div>
      </section>

      <!-- Contact -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Contact</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          Pour toute question ou suggestion, contactez-nous.
        </p>
      </section>

      <!-- Footer -->
      <section class="text-center py-gutter-md">
        <p class="font-body text-body-xs text-on-surface/60">© 2024 MobiTrace. Tous droits réservés.</p>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>