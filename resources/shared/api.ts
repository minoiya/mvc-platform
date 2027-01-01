import axios, { type InternalAxiosRequestConfig } from 'axios';
import { adminUrl } from '@/shared/admin-url';
import {
  clearAuthSession,
  getAccessToken,
  getAuthSession,
  saveAuthSession,
  type StoredAuthSession,
} from '@/shared/auth-storage';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

function getApiBaseUrl(): string {
  return document.body?.dataset.apiBaseUrl || '/api/v1';
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// Separate axios instance so refresh requests bypass apiClient interceptors
const refreshClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<StoredAuthSession | null> | null = null;

async function refreshAuthSession(): Promise<StoredAuthSession | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const session = await getAuthSession();
        const body = session?.refreshToken ? { refreshToken: session.refreshToken } : {};
        const response = await refreshClient.post<ApiSuccessResponse<StoredAuthSession>>('/auth/refresh', body);
        const newSession = response.data.data;
        await saveAuthSession(newSession);
        return newSession;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

// Attach Bearer token from localforage if available
apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle 401 responses by attempting a token refresh before redirecting to sign-in
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetryableRequestConfig;
    const requestUrl = originalRequest.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/sign-in') ||
      requestUrl.includes('/auth/sign-out') ||
      requestUrl.includes('/auth/refresh');

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const newSession = await refreshAuthSession();

    if (newSession) {
      originalRequest.headers.Authorization = `Bearer ${newSession.accessToken}`;
      return apiClient(originalRequest);
    }

    // Refresh failed: clear local session and redirect to sign-in
    const signInPath = adminUrl('/auth/sign-in');
    if (window.location.pathname !== signInPath) {
      await clearAuthSession();
      window.location.href = signInPath;
    }

    return Promise.reject(error);
  }
);
