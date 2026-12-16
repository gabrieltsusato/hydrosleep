import axios from 'axios';
import { tokenStorage } from './storage';
import type {
  AuthResponse,
  DashboardToday,
  DeleteSleepResponse,
  DeleteWaterResponse,
  FinishSleepResponse,
  ManualSleepInput,
  ManualSleepResponse,
  PublicUser,
  QuickWaterResponse,
  RegisterInput,
  StartSleepResponse,
  UpdateProfileInput,
  WeeklyReport,
} from './types';

export const AUTH_EXPIRED_EVENT = 'hs:auth-expired';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3333',
  timeout: 15_000,
});

// Envia o JWT em toda requisição
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token expirado/inválido -> limpa a sessão e avisa a UI
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  register: (body: RegisterInput) =>
    api.post<AuthResponse>('/auth/register', body).then((r) => r.data),
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
};

export const meApi = {
  get: () => api.get<PublicUser>('/me').then((r) => r.data),
  update: (body: UpdateProfileInput) => api.patch<PublicUser>('/me', body).then((r) => r.data),
};

export const dashboardApi = {
  today: () => api.get<DashboardToday>('/dashboard/today').then((r) => r.data),
};

export const waterApi = {
  quick: (amountMl: number) =>
    api.post<QuickWaterResponse>('/water/quick', { amountMl }).then((r) => r.data),
  remove: (id: string) => api.delete<DeleteWaterResponse>(`/water/${id}`).then((r) => r.data),
};

export const sleepApi = {
  start: () => api.post<StartSleepResponse>('/sleep/start').then((r) => r.data),
  finish: (qualityScore?: number) =>
    api
      .patch<FinishSleepResponse>('/sleep/finish', qualityScore ? { qualityScore } : {})
      .then((r) => r.data),
  manual: (body: ManualSleepInput) =>
    api.post<ManualSleepResponse>('/sleep/manual', body).then((r) => r.data),
  remove: (id: string) => api.delete<DeleteSleepResponse>(`/sleep/${id}`).then((r) => r.data),
};

export const reportsApi = {
  weekly: (limit = 12) =>
    api
      .get<{ reports: WeeklyReport[] }>('/reports/weekly', { params: { limit } })
      .then((r) => r.data.reports),
};
