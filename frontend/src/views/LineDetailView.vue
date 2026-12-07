<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const route = useRoute();
const router = useRouter();

const lineCode = computed(() => route.params.lineId as string || 'L19');

const lineInfo: Record<string, { name: string; direction: string; distance: string; duration: string; color: string }> = {
  'L19': { name: 'Cocody · Plateau', direction: 'Cocody → Plateau', distance: '12.4 km', duration: '35 min', color: '#123C43' },
  'L44': { name: 'Yopougon · Adjamé', direction: 'Yopougon → Adjamé', distance: '8.2 km', duration: '25 min', color: '#123C43' },
  'L27': { name: 'Abobo · Plateau', direction: 'Abobo → Plateau', distance: '15.1 km', duration: '45 min', color: '#123C43' },
};

const info = computed(() => lineInfo[lineCode.value] || lineInfo['L19']);

const buses = ref([
  { id: '4182', plate: '4182', direction: 'Cocody · Plateau', status: 'Recoupé', time: 'il y a 2 min', badgeClass: 'bg-success text-on-success' },
  { id: '4209', plate: '4209', direction: 'Plateau · Cocody', status: 'Récent', time: 'il y a 5 min', badgeClass: 'bg-secondary text-on-secondary' },
]);

function goBack() {
  router.back();
}

function startSharing() {
  router.push('/share');
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center gap-gutter-sm">
      <button @click="goBack" aria-label="Retour" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </button>
      <div class="flex flex-col">
        <h1 class="font-headline text-headline-md text-on-primary leading-tight">Fiche de ligne</h1>
        <span class="font-label text-label-sm text-on-primary/80">{{ info.name }}</span>
      </div>
    </header>

    <main class="flex-1 flex flex-col gap-gutter-md px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Line Info Card -->
      <article class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <header class="flex items-center gap-gutter-md">
          <span class="inline-flex items-center justify-center min-w-[48px] h-11 px-gutter-sm rounded bg-primary text-on-primary font-mono tabular-nums">
            <span class="font-mono text-mono-md">{{ lineCode }}</span>
          </span>
          <div>
            <h2 class="font-title text-title-md text-on-surface">{{ info.name }}</h2>
            <p class="font-body text-body-sm text-on-surface/80">{{ info.direction }}</p>
          </div>
        </header>

        <div class="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline/10">
          <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-on-surface/70">Distance</span>
            <span class="font-mono text-mono-md text-primary tabular-nums">{{ info.distance }}</span>
          </div>
          <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-on-surface/70">Durée estimée</span>
            <span class="font-mono text-mono-md text-primary tabular-nums">{{ info.duration }}</span>
          </div>
        </div>
      </article>

      <!-- Buses on this line -->
      <section aria-label="Bus sur cette ligne" class="flex flex-col gap-gutter-sm">
        <h2 class="font-title text-title-md text-primary">Bus localisés sur cette ligne</h2>
        <div class="flex flex-col gap-gutter-sm">
          <div v-for="bus in buses" :key="bus.id" role="button" tabindex="0" class="w-full bg-surface text-on-surface rounded-md border border-outline/15 p-gutter-md flex items-center justify-between gap-gutter-md hover:border-secondary transition-colors duration-state-change cursor-pointer">
            <div class="flex items-center gap-gutter-md">
              <span class="inline-flex items-center justify-center min-w-[40px] h-9 px-gutter-sm rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums">{{ bus.plate }}</span>
              <div>
                <h3 class="font-title text-title-md text-on-surface">{{ bus.direction }}</h3>
                <p class="font-body text-body-sm text-on-surface/80">{{ bus.status }} · {{ bus.time }}</p>
              </div>
            </div>
            <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="bus.badgeClass">
              <span class="font-label text-label-sm">{{ bus.status }}</span>
            </span>
          </div>
        </div>
      </section>

      <!-- CTA -->
      <button type="button" @click="startSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] transition-all duration-state-change">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">share_location</span>
        <span class="font-label text-label-lg">Partager ma position sur cette ligne</span>
      </button>
    </main>

    <BottomNav />
  </div>
</template>