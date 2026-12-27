import { isProduction } from '#config/env';

function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name]?.trim();
  if (value && value.length >= 32) return value;
  if (isProduction) {
    throw new Error(`${name} must be set and at least 32 characters in production`);
  }
  return devFallback;
}

export const jwtAccessSecret = requireSecret('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-min-32-chars');

export const jwtRefreshSecret = requireSecret('JWT_REFRESH_SECRET', 'dev-only-refresh-secret-change-me-min-32-chars');

export const jwtAccessExpiresInSeconds = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? '3600');

export const jwtRefreshExpiresInSeconds = Number(process.env.JWT_REFRESH_EXPIRES_IN_SECONDS ?? '604800');
