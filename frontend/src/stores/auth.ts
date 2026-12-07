import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { User, Contributor } from '@/types/api';
import { api } from '@/services/api';

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<User | null>(null);
  const contributor = ref<Contributor | null>(null);
  const isAuthenticated = ref(false);
  const installPromptAvailable = ref(false);
  const isLoading = ref(false);

  // Computed
  const userName = computed(() => user.value?.name || contributor.value?.name || 'Utilisateur');
  const userId = computed(() => user.value?.id || contributor.value?.id);
  const isContributor = computed(() => !!contributor.value);

  // Actions
  async function init() {
    isLoading.value = true;
    try {
      // Check for stored auth token
      const token = localStorage.getItem('auth_token');
      const contributorId = localStorage.getItem('contributor_id');
      
      if (token) {
        // Validate token with backend
        const response = await api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
        user.value = response.data;
        isAuthenticated.value = true;
      } else if (contributorId) {
        // Restore contributor session
        const response = await api.get(`/contributors/${contributorId}`);
        contributor.value = response.data;
        isAuthenticated.value = true;
      }
    } catch (error) {
      // Token invalid, clear storage
      clearAuth();
    } finally {
      isLoading.value = false;
    }
  }

  async function login(credentials: { email: string; password: string }) {
    isLoading.value = true;
    try {
      const response = await api.post('/auth/login', credentials);
      const { user: userData, token } = response.data;
      
      user.value = userData;
      isAuthenticated.value = true;
      localStorage.setItem('auth_token', token);
      
      return userData;
    } finally {
      isLoading.value = false;
    }
  }

  async function registerContributor(data: { name?: string; deviceId: string }) {
    isLoading.value = true;
    try {
      const response = await api.post('/contributors', data);
      contributor.value = response.data;
      isAuthenticated.value = true;
      localStorage.setItem('contributor_id', response.data.id);
      
      return response.data;
    } finally {
      isLoading.value = false;
    }
  }

  function logout() {
    clearAuth();
    localStorage.removeItem('auth_token');
    localStorage.removeItem('contributor_id');
  }

  function clearAuth() {
    user.value = null;
    contributor.value = null;
    isAuthenticated.value = false;
  }

  function setInstallPromptAvailable(available: boolean) {
    installPromptAvailable.value = available;
  }

  return {
    // State
    user,
    contributor,
    isAuthenticated,
    installPromptAvailable,
    isLoading,
    // Computed
    userName,
    userId,
    isContributor,
    // Actions
    init,
    login,
    registerContributor,
    logout,
    clearAuth,
    setInstallPromptAvailable,
  };
});