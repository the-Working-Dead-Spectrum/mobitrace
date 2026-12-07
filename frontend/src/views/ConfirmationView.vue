<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const router = useRouter();
const isConfirmed = ref(false);

function confirmEnd() {
  isConfirmed.value = true;
}

function continueSharing() {
  router.back();
}

function goHome() {
  router.push('/');
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center gap-gutter-sm">
      <button @click="router.back()" aria-label="Retour" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <div class="flex flex-col">
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Fin de trajet</h1>
        <span class="font-label text-label-sm text-on-primary/80">Confirmation</span>
      </div>
    </header>

    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg">
      <div v-if="!isConfirmed" class="w-full bg-surface text-on-surface rounded-lg border border-warning p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
        <div class="flex items-start gap-gutter-md">
          <span class="inline-flex items-center justify-center w-11 h-11 rounded-md bg-warning text-on-warning shrink-0" aria-hidden="true">
            <span class="material-symbols-outlined text-[24px]">warning</span>
          </span>
          <div>
            <h2 class="font-title text-title-md text-on-surface">Fin de trajet suspectée</h2>
            <p class="font-body text-body-sm text-on-surface/80">Le bus semble être à l'arrêt. Voulez-vous continuer le partage ?</p>
          </div>
        </div>

        <div class="flex flex-col gap-gutter-sm pt-gutter-sm">
          <button @click="continueSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">play_arrow</span>
            <span class="font-label text-label-lg">Continuer le partage</span>
          </button>
          <button @click="confirmEnd" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-md py-gutter-md rounded-md bg-danger text-on-danger font-label shadow-sm hover:opacity-90">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">stop_circle</span>
            <span class="font-label text-label-lg">Arrêter le partage</span>
          </button>
        </div>
      </div>

      <div v-else class="w-full bg-surface text-on-surface rounded-lg border border-success p-gutter-xl flex flex-col items-center text-center gap-gutter-md shadow-sm">
        <span class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-success text-on-success" aria-hidden="true">
          <span class="material-symbols-outlined text-[26px]">check_circle</span>
        </span>
        <div class="flex flex-col gap-gutter-xs">
          <h2 class="font-headline text-headline-md text-primary">Partage arrêté</h2>
          <p class="font-body text-body-md text-on-surface/80 text-pretty">Merci pour votre contribution. Votre téléphone ne partage plus sa position.</p>
        </div>
        <button @click="goHome" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-secondary text-on-secondary font-label hover:opacity-90">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">map</span>
          <span class="font-label text-label-lg">Revenir à la carte</span>
        </button>
      </div>
    </main>

    <BottomNav />
  </div>
</template>