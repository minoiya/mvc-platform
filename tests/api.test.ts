import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it } from 'node:test';
import { SignJWT } from 'jose';
import { createApp } from '#app';
import { jwtAccessSecret } from '#config/security';
import type { AuthSessionResponse } from '#contracts/auth';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type { CreateUserRequest, UpdateUserProfileRequest, UserProfile } from '#contracts/user';
import { closeDatabase } from '#database/index';
import * as realAuthService from '#services/auth';
import * as realUserService from '#services/user';

interface FakeUser extends UserProfile {
  password: string;
}

interface AuthUserRecord {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  isAdmin: boolean;
}

const secretKey = new TextEncoder().encode(jwtAccessSecret);

let fakeUsers: FakeUser[] = [];
let idCounter = 1;

function toProfile(user: FakeUser): UserProfile {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    isAdmin: user.isAdmin,
  };
}

function resetFixtures(): void {
  idCounter = 1;
  fakeUsers = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      username: 'admin',
      fullName: 'Administrator',
      isAdmin: true,
      password: 'admin-password-123',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      username: 'agung',
      fullName: 'Agung Dirgantara',
      isAdmin: false,
      password: 'secret-password',
    },
  ];
}

async function signTestToken(user: Pick<FakeUser, 'id' | 'username' | 'isAdmin'>): Promise<string> {
  return new SignJWT({ username: user.username, isAdmin: user.isAdmin, type: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secretKey);
}

const fakeUserService: typeof realUserService = {
  ...realUserService,
  listUsers: async (): Promise<UserProfile[]> => fakeUsers.map(toProfile),
  getUserById: async (userId: string): Promise<UserProfile | null> => {
    const found = fakeUsers.find((u) => u.id === userId);
    return found ? toProfile(found) : null;
  },
  getUserAuthByUsername: async (username: string): Promise<AuthUserRecord | null> => {
    const found = fakeUsers.find((u) => u.username === username);
    if (!found) return null;

    return {
      id: found.id,
      username: found.username,
      fullName: found.fullName,
      passwordHash: found.password,
      isAdmin: found.isAdmin,
    };
  },
  createUser: async (input: CreateUserRequest, passwordOverride?: string): Promise<UserProfile> => {
    const created: FakeUser = {
      id: `33333333-3333-4333-8333-${String(idCounter++).padStart(12, '0')}`,
      username: input.username,
      fullName: input.fullName,
      isAdmin: false,
      password: passwordOverride ?? input.password ?? 'default-pass-123',
    };
    fakeUsers.push(created);
    return toProfile(created);
  },
  updateUser: async (userId: string, input: UpdateUserProfileRequest): Promise<UserProfile | null> => {
    const target = fakeUsers.find((u) => u.id === userId);
    if (!target) return null;
    if (input.fullName !== undefined) target.fullName = input.fullName;
    return toProfile(target);
  },
  setUserAdmin: async (userId: string, isAdmin: boolean): Promise<UserProfile | 'LAST_ADMIN' | null> => {
    const target = fakeUsers.find((u) => u.id === userId);
    if (!target) return null;
    if (!isAdmin && target.isAdmin) {
      const adminCount = fakeUsers.filter((u) => u.isAdmin).length;
      if (adminCount <= 1) return 'LAST_ADMIN';
    }
    target.isAdmin = isAdmin;
    return toProfile(target);
  },
  deleteUser: async (userId: string): Promise<boolean | 'LAST_ADMIN'> => {
    const idx = fakeUsers.findIndex((u) => u.id === userId);
    if (idx === -1) return false;
    const target = fakeUsers[idx];
    if (target.isAdmin) {
      const adminCount = fakeUsers.filter((u) => u.isAdmin).length;
      if (adminCount <= 1) return 'LAST_ADMIN';
    }
    fakeUsers.splice(idx, 1);
    return true;
  },
};

const fakeAuthService: typeof realAuthService = {
  ...realAuthService,
  signUp: async (input: { username: string; password: string; fullName: string }): Promise<UserProfile> => {
    const created: FakeUser = {
      id: `44444444-4444-4444-8444-${String(idCounter++).padStart(12, '0')}`,
      username: input.username,
      fullName: input.fullName,
      isAdmin: false,
      password: input.password,
    };
    fakeUsers.push(created);
    return toProfile(created);
  },
  signIn: async (input: { identity: string; password: string }): Promise<AuthSessionResponse | null> => {
    const user = fakeUsers.find((u) => u.username === input.identity);
    if (!user || user.password !== input.password) return null;
    const accessToken = await signTestToken(user);
    return {
      accessToken,
      refreshToken: `rt_${user.id}`,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  },
  signOut: async (): Promise<{ revoked: boolean }> => ({ revoked: true }),
};

let server: http.Server;
let baseUrl: string;

before(async () => {
  const app = createApp({ userService: fakeUserService, authService: fakeAuthService });
  server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  server.closeAllConnections?.();

  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });

  await closeDatabase();
});

beforeEach(() => {
  resetFixtures();
});

async function request<T = unknown>(
  path: string,
  init?: RequestInit & { token?: string }
): Promise<{ status: number; body: T; headers: Headers }> {
  const { token, headers: extraHeaders, ...rest } = init ?? {};
  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(extraHeaders ?? {}),
    },
  });

  const body = (await response.json()) as T;
  return { status: response.status, body, headers: response.headers };
}

describe('Auth guards & INVALID_CREDENTIALS', () => {
  it('POST /api/v1/auth/sign-in returns 401 INVALID_CREDENTIALS for wrong password', async () => {
    const res = await request<ApiError>('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identity: 'admin', password: 'wrong-password' }),
    });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('GET /api/v1/users returns 401 without bearer token', async () => {
    const res = await request<ApiError>('/api/v1/users');

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('GET /api/v1/users returns 403 for non-admin user', async () => {
    const login = await request<ApiSuccess<AuthSessionResponse>>('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identity: 'agung', password: 'secret-password' }),
    });

    const res = await request<ApiError>('/api/v1/users', {
      token: login.body.data.accessToken,
    });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  it('GET /api/v1/users/profile/:userId blocks non-admin viewing another user profile', async () => {
    const login = await request<ApiSuccess<AuthSessionResponse>>('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identity: 'agung', password: 'secret-password' }),
    });

    const res = await request<ApiError>('/api/v1/users/profile/11111111-1111-4111-8111-111111111111', {
      token: login.body.data.accessToken,
    });

    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });
});

describe('Admin role management & LAST_ADMIN guard', () => {
  async function getAdminToken(): Promise<string> {
    const login = await request<ApiSuccess<AuthSessionResponse>>('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identity: 'admin', password: 'admin-password-123' }),
    });
    assert.equal(login.status, 200);
    return login.body.data.accessToken;
  }

  it('PATCH /api/v1/users/:userId/role promotes non-admin to admin and allows demotion when >1 admin', async () => {
    const adminToken = await getAdminToken();
    const targetId = '22222222-2222-4222-8222-222222222222';

    const promote = await request<ApiSuccess<UserProfile>>(`/api/v1/users/${targetId}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isAdmin: true }),
    });

    assert.equal(promote.status, 200);
    assert.equal(promote.body.data.isAdmin, true);

    const demote = await request<ApiSuccess<UserProfile>>(`/api/v1/users/${targetId}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isAdmin: false }),
    });

    assert.equal(demote.status, 200);
    assert.equal(demote.body.data.isAdmin, false);
  });

  it('PATCH /api/v1/users/:userId/role returns 409 LAST_ADMIN when demoting the only admin', async () => {
    const adminToken = await getAdminToken();
    const adminId = '11111111-1111-4111-8111-111111111111';

    const res = await request<ApiError>(`/api/v1/users/${adminId}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isAdmin: false }),
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'LAST_ADMIN');
  });

  it('DELETE /api/v1/users/profile/:userId returns 409 LAST_ADMIN when deleting the only admin', async () => {
    const adminToken = await getAdminToken();
    const adminId = '11111111-1111-4111-8111-111111111111';

    const res = await request<ApiError>(`/api/v1/users/profile/${adminId}`, {
      method: 'DELETE',
      token: adminToken,
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'LAST_ADMIN');
  });
});

describe('Auth cookies (Set-Cookie & clear-cookie)', () => {
  it('POST /api/v1/auth/sign-in sets HttpOnly access_token and refresh_token cookies', async () => {
    const res = await request<ApiSuccess<AuthSessionResponse>>('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identity: 'admin', password: 'admin-password-123' }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const setCookies = res.headers.getSetCookie();
    const accessCookie = setCookies.find((cookie) => cookie.startsWith('access_token='));
    const refreshCookie = setCookies.find((cookie) => cookie.startsWith('refresh_token='));

    assert.ok(accessCookie, 'Expected Set-Cookie header for access_token');
    assert.ok(refreshCookie, 'Expected Set-Cookie header for refresh_token');
    assert.match(accessCookie, /HttpOnly/i);
    assert.match(refreshCookie, /HttpOnly/i);
    assert.match(accessCookie, /SameSite=Lax/i);
    assert.match(refreshCookie, /SameSite=Lax/i);
    assert.match(accessCookie, /Path=\//i);
    assert.match(refreshCookie, /Path=\//i);
  });

  it('POST /api/v1/auth/sign-out clears access_token and refresh_token cookies', async () => {
    const res = await request<ApiSuccess<{ revoked: boolean }>>('/api/v1/auth/sign-out', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: 'rt_test-refresh-token' }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.revoked, true);

    const setCookies = res.headers.getSetCookie();
    const accessCookie = setCookies.find((cookie) => cookie.startsWith('access_token='));
    const refreshCookie = setCookies.find((cookie) => cookie.startsWith('refresh_token='));

    assert.ok(accessCookie, 'Expected Set-Cookie header clearing access_token');
    assert.ok(refreshCookie, 'Expected Set-Cookie header clearing refresh_token');
    assert.match(accessCookie, /^access_token=;/);
    assert.match(refreshCookie, /^refresh_token=;/);
    assert.match(accessCookie, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/i);
    assert.match(refreshCookie, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/i);
  });
});
