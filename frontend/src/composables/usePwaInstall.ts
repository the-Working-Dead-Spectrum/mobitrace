import { ref, computed } from 'vue';
import type { BeforeInstallPromptEvent } from '@/types/api';

// Singleton PWA install prompt state (module-level, shared by all callers)
const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null);
const dismissed = ref(false);
let listenerRegistered = false;

const DISMISSED_KEY = 'mt-pwa-install-dismissed';

function isStandalone(): boolean {
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  const nav = navigator as unknown as { standalone?: boolean };
  return nav.standalone === true; // iOS Safari
}

function detectIOS(): boolean {
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function ensureListener() {
  if (listenerRegistered || typeof window === 'undefined') return;
  listenerRegistered = true;

  try {
    dismissed.value = localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    dismissed.value = false;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent Chrome's default mini-infobar; we show our own prompt card
    e.preventDefault();
    deferredPrompt.value = e as BeforeInstallPromptEvent;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt.value = null;
    dismissed.value = true;
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // storage unavailable
    }
  });
}

export function usePwaInstall() {
  ensureListener();

  const installed = computed(() => isStandalone());
  const isIOS = computed(() => detectIOS());

  // Chromium/Android/ChromeOS: native prompt available via beforeinstallprompt
  const canPrompt = computed(() => !!deferredPrompt.value && !dismissed.value && !installed.value);

  // iOS Safari: no beforeinstallprompt; show manual instructions instead
  const canShowIOSHint = computed(() => isIOS.value && !dismissed.value && !installed.value);

  const visible = computed(() => canPrompt.value || canShowIOSHint.value);

  async function promptInstall() {
    const evt = deferredPrompt.value;
    if (!evt) return;
    try {
      await evt.prompt();
      const choice = await evt.userChoice;
      if (choice.outcome === 'accepted') {
        dismissed.value = true;
        try {
          localStorage.setItem(DISMISSED_KEY, '1');
        } catch {
          // storage unavailable
        }
      } else {
        dismiss();
      }
    } catch {
      // prompt already consumed or unavailable
    } finally {
      deferredPrompt.value = null;
    }
  }

  function dismiss() {
    dismissed.value = true;
    deferredPrompt.value = null;
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // storage unavailable
    }
  }

  return { visible, canPrompt, canShowIOSHint, installed, promptInstall, dismiss };
}
