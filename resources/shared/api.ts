import axios from 'axios';
import { adminUrl } from '@/shared/admin-url';
import { clearAuthSession, getAccessToken } from '@/shared/auth-storage';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// Attach Bearer token from localforage if available
apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle 401 responses by clearing local auth state and redirecting to sign-in
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isSignInRequest = requestUrl.includes('/auth/sign-in');
      const signInPath = adminUrl('/auth/sign-in');
      const isOnSignInPage = window.location.pathname === signInPath;

      if (!isSignInRequest && !isOnSignInPage) {
        await clearAuthSession();
        window.location.href = signInPath;
      }
    }

    return Promise.reject(error);
  }
);
