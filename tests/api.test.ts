import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '#app';
import type { AuthSessionResponse } from '#contracts/auth';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type { UserProfile } from '#contracts/user';

let server: http.Server;
let baseUrl: string;

before(async () => {
  const app = createApp();
  server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

async function request<T = unknown>(
  path: string,
  init?: RequestInit
): Promise<{ status: number; body: T; headers: Headers }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json()) as T;
  return { status: response.status, body, headers: response.headers };
}

describe('System routes', () => {
  it('GET /health returns 200 and x-request-id header', async () => {
    const res = await request<ApiSuccess<{ status: string }>>('/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.ok(res.headers.get('x-request-id'));
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request<ApiError>('/v1/does-not-exist');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
    assert.ok(res.body.requestId);
  });
});

describe('Auth routes', () => {
  let refreshToken = '';

  it('POST /v1/auth/sign-up creates user in memory', async () => {
    const res = await request<ApiSuccess<{ user: UserProfile }>>('/v1/auth/sign-up', {
      method: 'POST',
      body: JSON.stringify({
        username: 'agung',
        password: 'secret-password',
        fullName: 'Agung Dirgantara',
      }),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.username, 'agung');
    assert.ok(res.body.data.user.id);
  });

  it('POST /v1/auth/sign-in returns mock bearer session', async () => {
    const res = await request<ApiSuccess<AuthSessionResponse>>('/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({
        identity: 'agung',
        password: 'secret-password',
      }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.tokenType, 'Bearer');
    refreshToken = res.body.data.refreshToken;
  });

  it('POST /v1/auth/sign-out revokes refresh token', async () => {
    const res = await request<ApiSuccess<{ revoked: boolean }>>('/v1/auth/sign-out', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.revoked, true);
  });
});

describe('Users routes', () => {
  let createdUserId = '';

  it('POST /v1/users creates a new user', async () => {
    const res = await request<ApiSuccess<UserProfile>>('/v1/users', {
      method: 'POST',
      body: JSON.stringify({ username: 'budi', fullName: 'Budi Santoso' }),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.username, 'budi');
    createdUserId = res.body.data.id;
  });

  it('GET /v1/users/profile/:userId returns user profile', async () => {
    const res = await request<ApiSuccess<UserProfile>>(`/v1/users/profile/${createdUserId}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.id, createdUserId);
  });
});
