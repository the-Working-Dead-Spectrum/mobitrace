import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { SharingSession, SharedPosition, SharePositionDto, CreateSharingSessionDto, StopSharingDto } from '@/types/api';
import { sharingApi } from '@/services/api';
import { useSocket } from '@/composables/useSocket';

export const useSharingStore = defineStore('sharing', () => {
  // State
  const currentSession = ref<SharingSession | null>(null);
  const sessionToken = ref<string | null>(null);
  const isSharing = ref(false);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const positions = ref<SharedPosition[]>([]);
  const stats = ref<{
    totalPositions: number;
    totalDistanceKm: number;
    durationMinutes: number;
    averageSpeed: number;
  } | null>(null);

  // Socket connection
  const { socket, connect, disconnect, on, off } = useSocket();

  // Computed
  const sessionStatus = computed(() => currentSession.value?.status || 'IDLE');
  const isActive = computed(() => sessionStatus.value === 'ACTIVE');
  const isPending = computed(() => sessionStatus.value === 'PENDING');
  const isSuspectedEnd = computed(() => sessionStatus.value === 'SUSPECTED_END');
  const isTerminusReached = computed(() => sessionStatus.value === 'TERMINUS_REACHED');
  const isStopped = computed(() => ['STOPPED', 'EXPIRED'].includes(sessionStatus.value));
  // Une session est en cours tant qu'elle n'est ni terminée ni supprimée :
  // c'est l'état utilisé par le bandeau persistant et les gardes anti-doublon
  const hasActiveShare = computed(() =>
    !!currentSession.value && ['PENDING', 'ACTIVE', 'SUSPECTED_END'].includes(sessionStatus.value)
  );
  const canSharePosition = computed(() => isActive.value);
  const lastPosition = computed(() => positions.value[positions.value.length - 1] || null);
  const currentPosition = computed(() => lastPosition.value || (currentSession.value ? {
    latitude: currentSession.value.lastLatitude!,
    longitude: currentSession.value.lastLongitude!,
    accuracy: currentSession.value.lastAccuracy!,
  } : null));

  // Actions
  async function startSession(data: CreateSharingSessionDto) {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await sharingApi.startSession(data);
      const dataResp = response.data.data || response.data;
      currentSession.value = dataResp;
      sessionToken.value = currentSession.value.sessionToken;
      positions.value = [];
      stats.value = null;

      // Store token for session restore
      localStorage.setItem('sharing_session_token', sessionToken.value!);

      // Connect to WebSocket for real-time updates
      await connect(sessionToken.value!);
      setupSocketListeners();

      return currentSession.value;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Erreur lors du démarrage de la session';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function giveConsent() {
    if (!currentSession.value) return;

    isLoading.value = true;
    try {
      const response = await sharingApi.giveConsent(currentSession.value.id);
      const dataResp = response.data.data || response.data;
      currentSession.value = dataResp;
      isSharing.value = true;

      // Mémoriser le consentement localement pour ne pas le redemander
      // à chaque démarrage de partage (révocable en décochant la case)
      try {
        localStorage.setItem('mt-consent-given', '1');
      } catch {
        // storage unavailable
      }

      // Start watching position
      startPositionWatch();
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Erreur lors de l\'activation';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function sharePosition(data: SharePositionDto) {
    if (!currentSession.value || !canSharePosition.value) {
      throw new Error('Session non active');
    }

    try {
      const response = await sharingApi.sharePosition(currentSession.value.id, data);
      const position = response.data.data || response.data;
      positions.value.push(position);
      return position;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Erreur lors de l\'envoi de la position';
      throw err;
    }
  }

  async function stopSession(data: StopSharingDto = {}) {
    if (!currentSession.value) return;

    isLoading.value = true;
    try {
      await sharingApi.stopSession(currentSession.value.id, data);
      currentSession.value = { ...currentSession.value, status: 'STOPPED', endedAt: new Date().toISOString() };
      isSharing.value = false;
      // La session est supprimée côté serveur : oublier le token local
      // (currentSession reste en mémoire pour l'écran récapitulatif)
      try {
        localStorage.removeItem('sharing_session_token');
      } catch {
        // storage unavailable
      }
      stopPositionWatch();
      cleanup();
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Erreur lors de l\'arrêt';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function loadSession(token: string) {
    isLoading.value = true;
    try {
      const response = await sharingApi.getByToken(token);
      const dataResp = response.data.data || response.data;
      currentSession.value = dataResp;
      sessionToken.value = token;

      // Load positions
      const positionsResponse = await sharingApi.getStats(currentSession.value.id);
      const statsData = positionsResponse.data.data || positionsResponse.data;
      stats.value = statsData;

      // Connect socket if session is active
      if (isActive.value || isPending.value || isSuspectedEnd.value) {
        await connect(token);
        setupSocketListeners();
      }

      return currentSession.value;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Session introuvable';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  // Restauration mémoïsée : la garde de route /share peut l'attendre sans relancer le chargement
  let restorePromise: Promise<void> | null = null;

  function restoreSession(): Promise<void> {
    if (!restorePromise) {
      restorePromise = (async () => {
        const token = localStorage.getItem('sharing_session_token');
        if (!token) return;
        try {
          await loadSession(token);
          // Session terminée côté serveur (terminus, arrêt, expiration) :
          // invalider l'état local pour libérer un nouveau partage
          if (currentSession.value && !hasActiveShare.value) {
            clearSession();
            return;
          }
          // Reprise d'un partage ACTIVE après redémarrage de l'app :
          // relancer l'envoi des positions (consentement déjà donné)
          if (isActive.value) {
            isSharing.value = true;
            startPositionWatch();
          }
        } catch {
          localStorage.removeItem('sharing_session_token');
        }
      })();
    }
    return restorePromise;
  }

  function setupSocketListeners() {
    if (!socket.value) return;

    on('sharing.trip.suspected_end', (data: any) => {
      if (currentSession.value && data.sessionId === currentSession.value.id) {
        currentSession.value.status = 'SUSPECTED_END';
        currentSession.value.suspectedEndAt = new Date().toISOString();
      }
    });

    on('sharing.trip.terminus_reached', (data: any) => {
      if (currentSession.value && data.sessionId === currentSession.value.id) {
        currentSession.value.status = 'TERMINUS_REACHED';
        currentSession.value.terminusReachedAt = new Date().toISOString();
        currentSession.value.endedAt = new Date().toISOString();
        isSharing.value = false;
        stopPositionWatch();
      }
    });

    on('sharing.session.stopped', (data: any) => {
      if (currentSession.value && data.sessionId === currentSession.value.id) {
        currentSession.value.status = 'STOPPED';
        currentSession.value.endedAt = new Date().toISOString();
        isSharing.value = false;
        stopPositionWatch();
        cleanup();
      }
    });

    on('bus.position.expired', (data: any) => {
      // Handle position expiry
    });
  }

  // Position watching
  let positionWatchId: number | null = null;

  function startPositionWatch() {
    if (!navigator.geolocation) {
      error.value = 'Géolocalisation non supportée';
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => sendPosition(position),
      (err) => handlePositionError(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    positionWatchId = navigator.geolocation.watchPosition(
      (position) => sendPosition(position),
      (err) => handlePositionError(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  }

  function stopPositionWatch() {
    if (positionWatchId !== null) {
      navigator.geolocation.clearWatch(positionWatchId);
      positionWatchId = null;
    }
  }

  async function sendPosition(position: GeolocationPosition) {
    if (!currentSession.value || !canSharePosition.value) return;

    const data: SharePositionDto = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      altitude: position.coords.altitude ?? undefined,
      speed: position.coords.speed ? position.coords.speed * 3.6 : undefined,
      heading: position.coords.heading ?? undefined,
      accuracy: position.coords.accuracy,
      timestamp: new Date(position.timestamp).toISOString(),
    };

    try {
      await sharePosition(data);
    } catch (err) {
      // Error already handled in sharePosition
    }
  }

  function handlePositionError(err: GeolocationPositionError) {
    const messages: Record<number, string> = {
      1: 'Permission de localisation refusée',
      2: 'Position non disponible',
      3: 'Délai d\'attente dépassé',
    };
    error.value = messages[err.code] || 'Erreur de géolocalisation';
  }

  function cleanup() {
    stopPositionWatch();
    disconnect();
    off('sharing.trip.suspected_end');
    off('sharing.trip.terminus_reached');
    off('sharing.session.stopped');
    off('bus.position.expired');
  }

  function clearSession() {
    currentSession.value = null;
    sessionToken.value = null;
    positions.value = [];
    stats.value = null;
    isSharing.value = false;
    error.value = null;
    localStorage.removeItem('sharing_session_token');
    cleanup();
  }

  return {
    // State
    currentSession,
    sessionToken,
    isSharing,
    isLoading,
    error,
    positions,
    stats,
    // Computed
    sessionStatus,
    isActive,
    isPending,
    isSuspectedEnd,
    isTerminusReached,
    isStopped,
    canSharePosition,
    hasActiveShare,
    lastPosition,
    currentPosition,
    // Actions
    startSession,
    giveConsent,
    sharePosition,
    stopSession,
    loadSession,
    restoreSession,
    clearSession,
    cleanup,
  };
});