import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'map',
    component: () => import('@/views/MapView.vue'),
    meta: { title: 'Carte - MobiTrace', requiresAuth: false },
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('@/views/SearchView.vue'),
    meta: { title: 'Recherche - MobiTrace', requiresAuth: false },
  },
  {
    path: '/line/:lineId',
    name: 'line-detail',
    component: () => import('@/views/LineDetailView.vue'),
    props: true,
    meta: { title: 'Ligne - MobiTrace', requiresAuth: false },
  },
  {
    path: '/share',
    name: 'share',
    component: () => import('@/views/ShareView.vue'),
    meta: { title: 'Partager ma position - MobiTrace', requiresAuth: false },
  },
  {
    path: '/share/:token',
    name: 'share-session',
    component: () => import('@/views/ShareSessionView.vue'),
    props: true,
    meta: { title: 'Session de partage - MobiTrace', requiresAuth: false },
  },
  {
    path: '/track/:token',
    name: 'track-session',
    component: () => import('@/views/TrackSessionView.vue'),
    props: true,
    meta: { title: 'Suivi en direct - MobiTrace', requiresAuth: false },
  },
  {
    path: '/line-tracking',
    name: 'line-tracking',
    component: () => import('@/views/LineTrackingView.vue'),
    meta: { title: 'Position des bus - MobiTrace', requiresAuth: false },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { title: 'Profil - MobiTrace', requiresAuth: true },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { title: 'Paramètres - MobiTrace', requiresAuth: false },
  },
  {
    path: '/confirm-end',
    name: 'confirm-end',
    component: () => import('@/views/ConfirmationView.vue'),
    meta: { title: 'Confirmation - MobiTrace', requiresAuth: false },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/AboutView.vue'),
    meta: { title: 'À propos - MobiTrace', requiresAuth: false },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

// Navigation guards
router.beforeEach(async (to, from, next) => {
  // Set document title
  document.title = to.meta.title as string || 'MobiTrace';

  // Anti-doublon : impossible de démarrer un second partage sur cet appareil.
  // La route /share (formulaire) redirige vers ma session déjà active.
  if (to.name === 'share') {
    const sharingStore = (await import('@/stores/sharing')).useSharingStore();
    await sharingStore.restoreSession();
    if (sharingStore.hasActiveShare && sharingStore.currentSession) {
      next({ name: 'share-session', params: { token: sharingStore.currentSession.sessionToken } });
      return;
    }
  }

  // Check auth requirement
  if (to.meta.requiresAuth) {
    const authStore = (await import('@/stores/auth')).useAuthStore();
    if (!authStore.isAuthenticated) {
      next({ name: 'map', query: { redirect: to.fullPath } });
      return;
    }
  }
  
  next();
});

export default router;