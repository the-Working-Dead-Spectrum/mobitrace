import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired
      localStorage.removeItem('auth_token');
      // Optionally redirect to login
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const linesApi = {
  getAll: (activeOnly = true) => api.get('/lines', { params: { activeOnly } }),
  getById: (id: string) => api.get(`/lines/${id}`),
  getByCode: (code: string) => api.get(`/lines/code/${code}`),
  getGeoJSON: (id: string) => api.get(`/lines/${id}/geojson`),
  getRoute: (id: string, direction: 'aller' | 'retour') => api.get(`/lines/${id}/routes/${direction}`),
  create: (data: any) => api.post('/lines', data),
  update: (id: string, data: any) => api.put(`/lines/${id}`, data),
  delete: (id: string) => api.delete(`/lines/${id}`),
};

export const vehiclesApi = {
  getAll: (lineId?: string, activeOnly = true) => api.get('/vehicles', { params: { lineId, activeOnly } }),
  getById: (id: string) => api.get(`/vehicles/${id}`),
  getByPlate: (plate: string) => api.get(`/vehicles/plate/${plate}`),
  getPosition: (id: string) => api.get(`/vehicles/${id}/position`),
  getHistory: (id: string, limit = 100) => api.get(`/vehicles/${id}/history`, { params: { limit } }),
  getWithPositions: (lineId: string) => api.get(`/vehicles/line/${lineId}/with-positions`),
  create: (data: any) => api.post('/vehicles', data),
  update: (id: string, data: any) => api.put(`/vehicles/${id}`, data),
  delete: (id: string) => api.delete(`/vehicles/${id}`),
};

export const positionsApi = {
  getVehicle: (vehicleId: string) => api.get(`/positions/vehicles/${vehicleId}`),
  getLine: (lineId: string) => api.get(`/positions/lines/${lineId}`),
  getSession: (sessionId: string) => api.get(`/positions/sessions/${sessionId}`),
  getBatch: (ids: string[]) => api.get('/positions/sessions/batch', { params: { ids: ids.join(',') } }),
  getHistory: (lineId: string, startDate: string, endDate: string, limit = 1000) =>
    api.get(`/positions/lines/${lineId}/history`, { params: { startDate, endDate, limit } }),
};

export const sharingApi = {
  startSession: (data: any) => api.post('/sharing/sessions', data),
  getByToken: (token: string) => api.get(`/sharing/sessions/token/${token}`),
  getById: (id: string) => api.get(`/sharing/sessions/${id}`),
  giveConsent: (id: string) => api.post(`/sharing/sessions/${id}/consent`),
  sharePosition: (id: string, data: any) => api.post(`/sharing/sessions/${id}/position`, data),
  stopSession: (id: string, data: any) => api.post(`/sharing/sessions/${id}/stop`, data),
  getStats: (id: string) => api.get(`/sharing/sessions/${id}/stats`),
  getActiveByLine: (lineId: string) => api.get(`/sharing/lines/${lineId}/active`),
  getAllActive: () => api.get('/sharing/sessions/active'),
  getActiveSessionsByLine: () => api.get('/sharing/sessions/active-by-line'),
};

export const authApi = {
  login: (credentials: { email: string; password: string }) => api.post('/auth/login', credentials),
  register: (data: { name?: string; deviceId: string }) => api.post('/contributors', data),
  getMe: () => api.get('/auth/me'),
};

export const contributorsApi = {
  getById: (id: string) => api.get(`/contributors/${id}`),
  update: (id: string, data: any) => api.put(`/contributors/${id}`, data),
};

export default api;