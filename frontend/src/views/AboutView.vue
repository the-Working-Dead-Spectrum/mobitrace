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

      <!-- Comment ça marche (le concept) -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Comment ça marche</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          Les horaires affichés ne disent pas où sont réellement les bus : bouchons, détours et retards
          les rendent vite théoriques. MobiTrace reconstruit donc la position des bus à partir des
          voyageurs eux-mêmes, sans aucun matériel installé dans les véhicules.
        </p>
        <ol class="flex flex-col gap-gutter-sm">
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums" aria-hidden="true">1</span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>Un voyageur à bord partage.</strong> En montant dans le bus, il active le partage
              de sa position GPS (avec son consentement explicite) pour sa ligne et sa direction.
              Son téléphone devient alors la position du bus en temps réel.
            </p>
          </li>
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums" aria-hidden="true">2</span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>Tous ceux qui attendent voient ce bus.</strong> Il apparaît sur la carte avec sa
              fraîcheur (récent, ancien, expiré) et sa fiabilité : « Recoupé » quand plusieurs
              voyageurs partagent la même ligne, ce qui confirme la position.
            </p>
          </li>
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums" aria-hidden="true">3</span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>À la descente, tout s'arrête.</strong> Le voyageur stoppe son partage — ou le
              terminus est atteint — et la session ainsi que toutes ses positions sont définitivement
              supprimées.
            </p>
          </li>
        </ol>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          L'accueil vous propose donc deux intentions : <strong>« J'attends un bus »</strong> pour
          consulter la carte et les bus proches, et <strong>« Je suis à bord »</strong> pour partager
          votre position aux autres voyageurs.
        </p>
      </section>

      <!-- Confidentialité & anonymat -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Confidentialité &amp; anonymat</h2>
        <ul class="flex flex-col gap-gutter-md">
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-background text-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]">shield</span>
            </span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>Contribution 100 % anonyme.</strong> Aucun compte, nom, e-mail ou numéro de
              téléphone n'est demandé. Un partage est visible uniquement comme « un bus de la ligne X,
              direction Y » : jamais votre identité, jamais un profil.
            </p>
          </li>
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-background text-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]">lock</span>
            </span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>Aucune information personnelle récoltée.</strong> En dehors de la position GPS
              d'un trajet partagé avec votre accord, rien d'autre n'est collecté : pas de revente de
              données, pas de publicité ciblée.
            </p>
          </li>
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-background text-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]">delete_forever</span>
            </span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>Suppression immédiate à l'arrêt.</strong> Quand vous arrêtez le partage (ou au
              terminus), la session et toutes ses positions sont définitivement supprimées de nos bases.
            </p>
          </li>
          <li class="flex gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded bg-background text-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[18px]">visibility_off</span>
            </span>
            <p class="font-body text-body-sm text-on-surface/85 text-pretty">
              <strong>La simple consultation reste privée.</strong> Regarder la carte ou une ligne
              n'envoie pas votre position au serveur : elle sert uniquement sur votre appareil à
              afficher les bus proches de vous.
            </p>
          </li>
        </ul>
      </section>

      <!-- Permissions demandées -->
      <section class="bg-surface text-on-surface rounded-lg border border-outline/15 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 class="font-title text-title-md text-primary uppercase">Permissions demandées</h2>
        <p class="font-body text-body-sm text-on-surface/85 text-pretty">
          Une seule permission du navigateur est réellement utilisée : la localisation. Voici à quoi
          elle sert, quand elle est demandée, et ce qui se passe si vous la refusez.
        </p>

        <div class="flex flex-col gap-gutter-sm">
          <div class="flex gap-gutter-sm bg-background rounded p-gutter-md border border-outline/15">
            <span class="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-primary text-on-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[20px]">my_location</span>
            </span>
            <div class="flex flex-col gap-gutter-xs min-w-0">
              <h3 class="font-title text-title-sm text-on-surface">Localisation (GPS)</h3>
              <p class="font-body text-body-sm text-on-surface/85 text-pretty">
                <strong>Pour partager (à bord)</strong> : uniquement après votre consentement
                explicite, pour diffuser la position du bus aux autres voyageurs le temps du trajet.
              </p>
              <p class="font-body text-body-sm text-on-surface/85 text-pretty">
                <strong>Pour consulter</strong> : pour vous centrer sur la carte, afficher les bus
                dans un rayon autour de vous et estimer la distance et l'heure d'arrivée à votre
                arrêt. Dans ce cas, votre position reste sur votre appareil et n'est pas transmise.
              </p>
              <p class="font-body text-body-sm text-on-surface/85 text-pretty">
                <strong>Si vous refusez</strong> : vous pouvez toujours consulter les lignes et les
                arrêts sans GPS ; le partage de position sera impossible tant que la permission n'est
                pas accordée. Vous pouvez la modifier à tout moment dans les paramètres du navigateur.
              </p>
            </div>
          </div>

          <div class="flex gap-gutter-sm bg-background rounded p-gutter-md border border-outline/15">
            <span class="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-primary text-on-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[20px]">install_mobile</span>
            </span>
            <div class="flex flex-col gap-gutter-xs min-w-0">
              <h3 class="font-title text-title-sm text-on-surface">Installation sur l'écran d'accueil (PWA)</h3>
              <p class="font-body text-body-sm text-on-surface/85 text-pretty">
                Optionnelle et uniquement à votre demande : elle ajoute un raccourci MobiTrace sur
                votre écran d'accueil et permet un fonctionnement hors ligne. Aucune donnée
                supplémentaire n'est alors collectée.
              </p>
            </div>
          </div>

          <div class="flex gap-gutter-sm bg-background rounded p-gutter-md border border-outline/15">
            <span class="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-primary text-on-primary" aria-hidden="true">
              <span class="material-symbols-outlined text-[20px]">storage</span>
            </span>
            <div class="flex flex-col gap-gutter-xs min-w-0">
              <h3 class="font-title text-title-sm text-on-surface">Stockage local (sur votre appareil)</h3>
              <p class="font-body text-body-sm text-on-surface/85 text-pretty">
                Pour reprendre un partage en cours, mémoriser votre consentement (afin de ne pas vous
                le redemander à chaque fois — révocable en décochant la case) et garder une copie de
                l'application pour le mode hors ligne. Ces données restent sur votre appareil.
              </p>
            </div>
          </div>

          <p class="font-body text-body-sm text-on-surface/75 text-pretty">
            Jamais demandées : caméra, microphone, contacts, fichiers ou notifications.
          </p>
        </div>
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
        <a href="mailto:adoukoakichi@gmail.com" class="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-background text-primary border border-outline/20 font-label hover:border-secondary transition-colors duration-state-change ease-state-change">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">mail</span>
          <span>adoukoakichi@gmail.com</span>
        </a>
      </section>

      <!-- Footer -->
      <section class="text-center py-gutter-md">
        <p class="font-body text-body-xs text-on-surface/60">© 2026 MobiTrace. Tous droits réservés.</p>
      </section>
    </main>

    <!-- Bottom Navigation -->
    <BottomNav />
  </div>
</template>