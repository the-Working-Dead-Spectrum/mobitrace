<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSharingStore } from '@/stores/sharing';

const route = useRoute();
const router = useRouter();
const sharingStore = useSharingStore();

// Visible partout sauf sur ma propre page de partage (j'y suis déjà)
const visible = computed(() => {
  if (!sharingStore.hasActiveShare || !sharingStore.currentSession) return false;
  const onMySessionPage =
    route.name === 'share-session' &&
    String(route.params.token) === sharingStore.currentSession.sessionToken;
  return !onMySessionPage;
});

const statusLabel = computed(() => {
  switch (sharingStore.sessionStatus) {
    case 'SUSPECTED_END':
      return 'Fin suspectée';
    case 'PENDING':
      return 'Démarrage…';
    default:
      return 'En partage';
  }
});

// Durée écoulée depuis le début du partage (rafraîchie chaque seconde)
const elapsedSeconds = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

function computeElapsed() {
  const startedAt = sharingStore.currentSession?.startedAt;
  if (!startedAt) {
    elapsedSeconds.value = 0;
    return;
  }
  const start = new Date(startedAt).getTime();
  elapsedSeconds.value = Number.isNaN(start)
    ? 0
    : Math.max(0, Math.floor((Date.now() - start) / 1000));
}

const elapsedLabel = computed(() => {
  const total = elapsedSeconds.value;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
});

watch(
  visible,
  (isVisible) => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (isVisible) {
      computeElapsed();
      timer = setInterval(computeElapsed, 1000);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

function goMySession() {
  const token = sharingStore.currentSession?.sessionToken;
  if (token) {
    router.push({ name: 'share-session', params: { token } });
  }
}
</script>

<template>
  <div
    v-if="visible"
    class="fixed inset-x-0 bottom-20 z-30 flex justify-center pointer-events-none px-page-margin"
  >
    <button
      type="button"
      @click="goMySession"
      class="pointer-events-auto w-full max-w-[358px] inline-flex items-center gap-gutter-sm bg-primary text-on-primary rounded-md px-gutter-md py-gutter-sm shadow-lg border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change"
      :aria-label="`${statusLabel} : ligne ${sharingStore.currentSession?.line?.code || ''}. Touchez pour voir votre partage et l'arrêter.`"
    >
      <span class="relative flex w-2.5 h-2.5 shrink-0" aria-hidden="true">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
        <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-success"></span>
      </span>
      <span class="flex flex-col items-start min-w-0 flex-1">
        <span class="font-label text-label-sm truncate w-full text-left">
          {{ statusLabel }} — Ligne {{ sharingStore.currentSession?.line?.code || '?' }} ·
          {{ sharingStore.currentSession?.direction === 'retour' ? 'Retour' : 'Aller' }}
        </span>
        <span class="font-body text-body-sm opacity-80 truncate w-full text-left">
          Toucher pour voir / arrêter mon partage
        </span>
      </span>
      <span class="font-mono text-mono-sm tabular-nums shrink-0">{{ elapsedLabel }}</span>
      <span class="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">chevron_right</span>
    </button>
  </div>
</template>
