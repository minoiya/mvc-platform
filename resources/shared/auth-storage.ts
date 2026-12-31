import localforage from 'localforage';

const authStore = localforage.createInstance({
  name: 'minoiya',
  storeName: 'auth',
});

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

const SESSION_KEY = 'session';

export async function saveAuthSession(session: StoredAuthSession): Promise<void> {
  await authStore.setItem(SESSION_KEY, session);
}

export async function getAuthSession(): Promise<StoredAuthSession | null> {
  return authStore.getItem<StoredAuthSession>(SESSION_KEY);
}

export async function getAccessToken(): Promise<string | null> {
  const session = await getAuthSession();
  return session?.accessToken ?? null;
}

export async function clearAuthSession(): Promise<void> {
  await authStore.removeItem(SESSION_KEY);
}

export async function buildAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
