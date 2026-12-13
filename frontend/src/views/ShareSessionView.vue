<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSharingStore } from '@/stores/sharing';
import BottomNav from '@/components/layout/BottomNav.vue';

const route = useRoute();
const router = useRouter();
const sharingStore = useSharingStore();

const token = computed(() => route.params.token as string);
const isStopped = ref(false);
const startTimeKey = computed(() => `share-start:${token.value}`);
const elapsedSeconds = ref(0);

let timer: ReturnType<typeof setInterval> | null = null;

const destinationLabel = computed(() => {
  const s = sharingStore.currentSession;
  if (!s) return '';
  if (s.destinationType === 'stop' && s.alightingStopName) {
    return `Arrêt : ${s.alightingStopName}`;
  }
  if (s.destinationType === 'terminus') {
    return `Terminus : ${s.line?.name || 'Ligne SOTRA'}`;
  }
  return '';
});

const elapsedFormatted = computed(() => {
  const mins = Math.floor(elapsedSeconds.value / 60);
  const secs = elapsedSeconds.value % 60;
  return `${String(mins).padStart(2, '0')} min ${String(secs).padStart(2, '0')} s`;
});

const endTime = computed(() => {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
});

const lastStop = computed(() => {
  const s = sharingStore.currentSession;
  if (!s) return '—';
  if (s.destinationType === 'stop' && s.alightingStopName) {
    return s.alightingStopName;
  }
  if (s.destinationType === 'terminus') {
    return s.line?.name ? `Terminus : ${s.line.name}` : 'Terminus';
  }
  return '—';
});

function computeElapsed() {
  const stored = localStorage.getItem(startTimeKey.value);
  const start = stored ? parseInt(stored, 10) : Date.now();
  if (!stored) localStorage.setItem(startTimeKey.value, String(start));
  elapsedSeconds.value = Math.max(0, Math.floor((Date.now() - start) / 1000));
}

onMounted(async () => {
  if (token.value) {
    try {
      await sharingStore.loadSession(token.value);
      if (sharingStore.isPending || (sharingStore.isActive && !sharingStore.isSharing)) {
        await sharingStore.giveConsent();
      }
    } catch (err) {
      console.error('Failed to load session:', err);
    }
  }
  computeElapsed();
  timer = setInterval(() => {
    if (!isStopped.value) computeElapsed();
  }, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  // Ne pas arrêter le partage ici : quitter cette page (navigation, bandeau
  // « En partage ») ne doit pas couper l'envoi des positions. L'arrêt
  // explicite (stopSession) et les fins automatiques nettoient le store.
});

async function stopSharing() {
  try {
    const session = sharingStore.currentSession;
    const dto: any = { reason: 'User stopped' };
    if (session?.destinationType === 'stop' && session?.alightingStopId) {
      dto.alightingStopId = session.alightingStopId;
      dto.alightingStopName = session.alightingStopName;
    }
    await sharingStore.stopSession(dto);
    isStopped.value = true;
  } catch (err) {
    console.error('Stop failed:', err);
  }
}

function goBack() {
  router.push('/');
}

function getTrackingLink() {
  return `${window.location.origin}/track/${token.value}`;
}

async function copyTrackingLink() {
  const link = getTrackingLink();
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    // Fallback
  }
}
</script>

<template>
  <div class="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col">
    <!-- Task Flow Header -->
    <header class="bg-primary text-on-primary px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <button @click="goBack" aria-label="Retour à la carte" class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary border border-on-primary/20 hover:bg-secondary hover:text-on-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        </button>
        <div class="flex flex-col">
          <h1 class="font-headline text-headline-md text-on-primary leading-tight">Partage en cours</h1>
          <span class="font-label text-label-sm text-on-primary/80">Contribution anonyme</span>
        </div>
      </div>
      <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label" :class="isStopped ? 'bg-background text-on-background' : 'bg-success text-on-success'">
        <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{{ isStopped ? 'pause_circle' : 'sensors' }}</span>
        <span class="font-label text-label-sm">{{ isStopped ? 'Arrêté' : 'Actif' }}</span>
      </span>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col gap-gutter-lg px-page-margin py-gutter-lg overflow-y-auto">
      <!-- Active State Panel -->
      <section v-if="!isStopped" aria-label="État du partage de position" class="flex flex-col gap-gutter-lg">
        <!-- Live Transmission Confirmation Card -->
        <div class="w-full bg-surface text-on-surface rounded-lg border border-success p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div class="flex items-start justify-between gap-gutter-sm">
            <div class="flex items-center gap-gutter-md">
              <span class="inline-flex items-center justify-center w-11 h-11 rounded-md bg-success text-on-success shrink-0" aria-hidden="true">
                <span class="material-symbols-outlined text-[24px]">my_location</span>
              </span>
              <div>
                <h2 class="font-title text-title-md text-on-surface">Position partagée en direct</h2>
                <p class="font-body text-body-sm text-on-surface/80">Visible anonymement sur la carte d'Abidjan</p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline/10">
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/70">Durée du partage</span>
              <span class="font-mono text-mono-md text-primary tabular-nums">{{ elapsedFormatted }}</span>
            </div>
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/70">Dernier envoi</span>
              <span class="font-mono text-mono-md text-primary tabular-nums">En direct</span>
            </div>
          </div>
        </div>

        <!-- Declared Bus Details Card -->
        <article class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <header class="flex items-center justify-between gap-gutter-sm">
            <span class="font-label text-label-sm text-primary uppercase">Bus déclaré</span>
            <a href="#modifier-bus" class="font-label text-label-sm text-primary underline underline-offset-4 hover:text-secondary">Modifier</a>
          </header>

          <div class="flex items-center gap-gutter-md">
            <span class="inline-flex items-center justify-center min-w-[48px] h-11 px-gutter-sm rounded bg-primary text-on-primary font-mono tabular-nums shrink-0">
              <span class="font-mono text-mono-md">{{ sharingStore.currentSession?.line?.code || 'L19' }}</span>
            </span>
            <div class="flex flex-col gap-0.5">
              <h2 class="font-title text-title-md text-on-surface">{{ sharingStore.currentSession?.line?.name || 'Cocody · Plateau' }}</h2>
              <p class="font-body text-body-sm text-on-surface/80">Direction : {{ sharingStore.currentSession?.direction === 'retour' ? 'Retour' : 'Aller' }}</p>
              <p v-if="destinationLabel" class="font-body text-body-sm text-on-surface/80">{{ destinationLabel }}</p>
            </div>
          </div>

          <div class="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline/10">
            <div class="flex items-center gap-gutter-xs">
              <span class="material-symbols-outlined text-secondary text-[18px]" aria-hidden="true">location_on</span>
              <span class="font-body text-body-sm text-on-surface/80">Zone actuelle : en cours</span>
            </div>
            <span class="font-label text-label-sm text-primary">GPS précis</span>
          </div>
        </article>

        <!-- Stop Sharing Button -->
        <div class="flex flex-col gap-gutter-sm">
          <button type="button" @click="stopSharing" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-lg py-gutter-md rounded-md bg-danger text-on-danger font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-opacity duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">stop_circle</span>
            <span class="font-label text-label-lg">Arrêter le partage</span>
          </button>
          <p class="font-body text-body-sm text-on-background/75 text-center">
            Appuyez ici dès que vous descendez du bus.
          </p>
        </div>

        <!-- Secondary Action -->
        <button type="button" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface text-primary border border-outline/25 font-label hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">report_problem</span>
          <span class="font-label text-label-lg">Signaler un incident sur la ligne {{ sharingStore.currentSession?.line?.code || '19' }}</span>
        </button>

        <!-- Share Tracking Link -->
        <button type="button" @click="copyTrackingLink" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-all duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">link</span>
          <span class="font-label text-label-lg">Partager le lien de suivi</span>
        </button>

        <!-- Transparency Notice -->
        <aside aria-label="Règles de confidentialité et limites d'usage" class="bg-surface rounded-md border border-outline/15 p-gutter-md flex flex-col gap-gutter-sm">
          <div class="flex items-start gap-gutter-sm">
            <span class="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0" aria-hidden="true">lock</span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              Votre identité et votre numéro ne sont jamais affichés publiquement avec la position du bus.
            </p>
          </div>
          <div class="flex items-start gap-gutter-sm pt-gutter-xs border-t border-outline/10">
            <span class="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0" aria-hidden="true">screen_lock_portrait</span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              Gardez cette page ouverte : la fermeture du navigateur ou la mise en veille du téléphone peut interrompre le partage.
            </p>
          </div>
        </aside>
      </section>

      <!-- Stopped State Panel: End of trip summary -->
      <section v-if="isStopped" aria-label="Confirmation de fin de trajet" class="flex flex-col gap-gutter-lg">
        <!-- Confirmation Banner Card -->
        <section aria-label="Confirmation d'arrêt du partage" class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col items-center text-center gap-gutter-md">
          <span class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-success text-on-success" aria-hidden="true">
            <span class="material-symbols-outlined text-[28px]">check</span>
          </span>
          <div class="flex flex-col gap-gutter-xs">
            <h2 class="font-headline text-headline-md text-primary text-balance">Partage de position arrêté</h2>
            <p class="font-body text-body-md text-on-surface/85 text-pretty max-w-prose">
              Merci pour votre contribution. Votre téléphone ne partage plus sa position.
            </p>
          </div>
        </section>

        <!-- Trip Summary Card -->
        <article class="w-full bg-surface text-on-surface rounded-lg border border-outline/15 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <header class="flex items-center justify-between gap-gutter-sm">
            <span class="font-label text-label-sm text-primary uppercase">Récapitulatif du trajet</span>
            <span class="font-mono text-mono-sm text-on-surface/70 tabular-nums">{{ endTime }}</span>
          </header>

          <div class="flex items-center gap-gutter-md">
            <span class="inline-flex items-center justify-center min-w-[48px] h-11 px-gutter-sm rounded bg-primary text-on-primary font-mono tabular-nums shrink-0">
              <span class="font-mono text-mono-md">{{ sharingStore.currentSession?.line?.code || 'L19' }}</span>
            </span>
            <div class="flex flex-col gap-0.5">
              <h3 class="font-title text-title-md text-on-surface">{{ sharingStore.currentSession?.line?.name || 'Cocody · Plateau' }}</h3>
              <p class="font-body text-body-sm text-on-surface/80">{{ sharingStore.currentSession?.direction === 'retour' ? 'Dir. Retour' : 'Dir. Aller' }} · {{ destinationLabel || 'Terminus' }}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline/10">
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/70">Durée partagée</span>
              <span class="font-mono text-mono-md text-primary tabular-nums">{{ elapsedFormatted }}</span>
            </div>
            <div class="bg-background rounded px-gutter-md py-gutter-sm flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface/70">Dernier arrêt</span>
              <span class="font-label text-label-sm text-primary">{{ lastStop }}</span>
            </div>
          </div>

          <div class="flex items-start gap-gutter-sm pt-gutter-xs border-t border-outline/10">
            <span class="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0" aria-hidden="true">shield</span>
            <p class="font-body text-body-sm text-on-surface/80 text-pretty">
              Aucune donnée personnelle n'a été associée à ce trajet.
            </p>
          </div>
        </article>

        <!-- Actions -->
        <div class="flex flex-col gap-gutter-sm mt-auto">
          <!-- Primary CTA: Revenir à la carte -->
          <button @click="goBack" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-md py-gutter-md rounded-md bg-secondary text-on-secondary font-label shadow-sm hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-opacity duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">map</span>
            <span class="font-label text-label-lg">Revenir à la carte</span>
          </button>

          <!-- Secondary Action: Signaler une observation -->
          <button type="button" class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface text-primary border border-outline/25 font-label hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">report_problem</span>
            <span class="font-label text-label-lg">Signaler un incident sur la ligne {{ sharingStore.currentSession?.line?.code || '19' }}</span>
          </button>

          <div class="pt-gutter-xs text-center">
            <a href="#" @click.prevent="goBack" class="font-label text-label-sm text-primary underline underline-offset-4 hover:text-secondary">
              Partager un autre trajet en bus
            </a>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>