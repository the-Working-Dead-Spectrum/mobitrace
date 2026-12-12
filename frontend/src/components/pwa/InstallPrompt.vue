<script setup lang="ts">
import { usePwaInstall } from '@/composables/usePwaInstall';

const { visible, canPrompt, promptInstall, dismiss } = usePwaInstall();
</script>

<template>
  <div
    v-if="visible"
    class="fixed inset-x-0 bottom-24 z-40 flex justify-center pointer-events-none px-page-margin"
  >
    <div
      class="pointer-events-auto w-full max-w-[358px] bg-surface text-on-surface rounded-lg border border-outline/15 shadow-lg p-gutter-md flex items-center gap-gutter-md"
      role="dialog"
      aria-label="Installer MobiTrace"
    >
      <img
        src="/pwa-192x192.png"
        alt=""
        width="48"
        height="48"
        class="w-12 h-12 rounded shrink-0"
      />
      <div class="flex flex-col gap-gutter-xs min-w-0 flex-1">
        <p class="font-title text-title-md text-on-surface">Installer MobiTrace</p>
        <p v-if="canPrompt" class="font-body text-body-sm text-on-surface/80 text-pretty">
          Un accès rapide au suivi des bus, même hors ligne.
        </p>
        <p v-else class="font-body text-body-sm text-on-surface/80 text-pretty">
          Touchez <strong>Partager</strong> puis « Sur l'écran d'accueil » pour installer l'app.
        </p>
        <div class="flex items-center gap-gutter-sm pt-gutter-xs">
          <button
            v-if="canPrompt"
            type="button"
            @click="promptInstall"
            class="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] transition-all duration-state-change ease-state-change"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Installer</span>
          </button>
          <button
            type="button"
            @click="dismiss"
            class="inline-flex items-center justify-center min-h-[40px] px-gutter-md rounded-md bg-surface text-primary border border-outline/25 font-label hover:bg-background transition-colors duration-state-change ease-state-change"
          >
            <span>{{ canPrompt ? 'Plus tard' : 'Fermer' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
