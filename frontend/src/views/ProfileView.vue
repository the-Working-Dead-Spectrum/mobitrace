<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useRouter } from 'vue-router';
import BottomNav from '@/components/layout/BottomNav.vue';

const authStore = useAuthStore();
const router = useRouter();

const userName = computed(() => authStore.userName || 'Utilisateur');
const isContributor = computed(() => authStore.isContributor);

function logout() {
  authStore.logout();
  router.push('/');
}

function goToSettings() {
  router.push('/settings');
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <div class="flex flex-col">
          <h1 class="font-headline text-headline-md text-on-primary leading-tight">Compte</h1>
          <span class="font-label text-label-sm text-on-primary/80">Votre profil MobiTrace</span>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Profile Card -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col items-center gap-gutter-md">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary text-on-secondary font-mono text-mono-xl tabular-nums">
          {{ userName.charAt(0).toUpperCase() }}
        </div>
        <h2 class="font-title text-title-md text-on-surface">{{ userName }}</h2>
        <p v-if="isContributor" class="font-body text-body-sm text-on-surface/80">Contributeur actif</p>
        <p v-else class="font-body text-body-sm text-on-surface/80">Utilisateur</p>
      </section>

      <!-- Menu -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
        <button type="button" @click="goToSettings" class="w-full flex items-center justify-between px-gutter-md py-gutter-md rounded-md bg-background text-on-surface border border-outline/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="font-body text-body-md text-on-surface">Paramètres</span>
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
        </button>
        <button type="button" class="w-full flex items-center justify-between px-gutter-md py-gutter-md rounded-md bg-background text-on-surface border border-outline/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="font-body text-body-md text-on-surface">À propos</span>
          <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">chevron_right</span>
        </button>
        <div class="pt-gutter-xs border-t border-outline/10"></div>
        <button type="button" @click="logout" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-md rounded-md bg-danger text-on-danger font-label hover:opacity-90 active:scale-[0.99] transition-all duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>
          <span class="font-label text-label-lg">Se déconnecter</span>
        </button>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>