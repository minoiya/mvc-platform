import type { ServerResponse } from 'node:http';
import type { CorsOptions } from 'cors';
import type { Response } from 'express';
import type { HelmetOptions } from 'helmet';
import { apiSubdomain, assetUrl, corsOrigin, isProduction } from '#config/env';

function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name]?.trim();
  if (value && value.length >= 32) return value;
  if (isProduction) {
    throw new Error(`${name} must be set and at least 32 characters in production`);
  }
  return devFallback;
}

const cdnOrigin = /^https?:\/\//i.test(assetUrl) ? new URL(assetUrl).origin : null;

const allowedOrigins = corsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const apiOrigins = apiSubdomain
  ? allowedOrigins.flatMap((origin) => {
      try {
        const url = new URL(origin);
        const parts = url.hostname.split('.');
        const rootDomain = parts.length > 2 ? parts.slice(1).join('.') : url.hostname;
        return [`${url.protocol}//${apiSubdomain}.${rootDomain}`];
      } catch {
        return [];
      }
    })
  : [];

const connectSrc = Array.from(new Set(["'self'", ...apiOrigins]));

export const jwtAccessSecret = requireSecret('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-min-32-chars');

export const jwtRefreshSecret = requireSecret('JWT_REFRESH_SECRET', 'dev-only-refresh-secret-change-me-min-32-chars');

export const jwtAccessExpiresInSeconds = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? '3600');

export const jwtRefreshExpiresInSeconds = Number(process.env.JWT_REFRESH_EXPIRES_IN_SECONDS ?? '604800');

export const corsOptions: CorsOptions = {
  origin: (requestOrigin, callback) => {
    // Allow non-browser requests (e.g., curl, server-to-server) or wildcard in dev
    if (!requestOrigin || corsOrigin === '*') {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(requestOrigin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin ${requestOrigin} is not allowed by CORS`));
  },
  credentials: true,
};

export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: isProduction
    ? {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            (_req, res: ServerResponse) => `'nonce-${(res as Response).locals.cspNonce}'`,
            ...(cdnOrigin ? [cdnOrigin] : []),
          ],
          styleSrc: ["'self'", "'unsafe-inline'", ...(cdnOrigin ? [cdnOrigin] : [])],
          fontSrc: ["'self'", 'data:', ...(cdnOrigin ? [cdnOrigin] : [])],
          imgSrc: [
            "'self'",
            'data:',
            'https://adminlte.io',
            'https://images.unsplash.com',
            ...(cdnOrigin ? [cdnOrigin] : []),
          ],
          connectSrc,
        },
      }
    : false,
};
