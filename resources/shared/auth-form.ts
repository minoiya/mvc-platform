import axios from 'axios';
import { apiClient } from '@/shared/api';
import { clearAuthSession, getAuthSession, saveAuthSession, type StoredAuthSession } from '@/shared/auth-storage';

interface ApiErrorResponse {
  success: false;
  error?: {
    code?: string;
    message?: string;
  };
}

interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

function showError(container: HTMLElement | null, message: string): void {
  if (!container) return;
  container.textContent = message;
  container.classList.remove('d-none');
}

function clearError(container: HTMLElement | null): void {
  if (!container) return;
  container.textContent = '';
  container.classList.add('d-none');
}

export function initSignInForm(options: { formId: string; redirectTo: string }): void {
  const form = document.getElementById(options.formId) as HTMLFormElement | null;
  if (!form) return;

  const errorBox = form.querySelector<HTMLElement>('[data-auth-error]');
  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(errorBox);

    const formData = new FormData(form);
    const identity = String(formData.get('identity') ?? '').trim();
    const password = String(formData.get('password') ?? '');

    if (!identity || !password) {
      showError(errorBox, 'Username and password are required.');
      return;
    }

    const originalLabel = submitBtn?.textContent ?? 'Sign In';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const response = await apiClient.post<ApiSuccessResponse<StoredAuthSession>>('/auth/sign-in', {
        identity,
        password,
      });

      const session = response.data.data;
      await saveAuthSession(session);

      window.location.href = options.redirectTo;
    } catch (error) {
      if (axios.isAxiosError<ApiErrorResponse>(error)) {
        const message = error.response?.data?.error?.message ?? 'Unable to sign in. Please check your credentials.';
        showError(errorBox, message);
      } else {
        showError(errorBox, 'An unexpected error occurred.');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  });
}

export function initSignOutButton(options: { selector: string; redirectTo: string }): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(options.selector);

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      button.disabled = true;

      try {
        const session = await getAuthSession();
        if (session?.refreshToken) {
          await apiClient.post('/auth/sign-out', {
            refreshToken: session.refreshToken,
          });
        } else {
          await apiClient.post('/auth/sign-out', { refreshToken: 'cookie-only' });
        }
      } catch {
        // Ignore network/revocation errors and proceed with local sign-out
      } finally {
        await clearAuthSession();
        window.location.href = options.redirectTo;
      }
    });
  }
}
