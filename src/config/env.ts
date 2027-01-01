const rawPort = (process.env.PORT ?? '3000').trim();

export const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();

export const parsedPort = Number(rawPort);

export const corsOrigin = (process.env.CORS_ORIGIN ?? '*').trim();

export const isDevelopment = nodeEnv === 'development';

export const isTest =
  nodeEnv === 'test' ||
  Boolean(process.env.NODE_TEST_CONTEXT) ||
  process.argv.includes('--test') ||
  process.execArgv.includes('--test');

export const isProduction = nodeEnv === 'production';

export const adminSubdomain = (process.env.ADMIN_SUBDOMAIN ?? 'admin').trim().toLowerCase();

export const apiSubdomain = (process.env.API_SUBDOMAIN ?? 'api').trim().toLowerCase();

export const assetUrl = (process.env.ASSET_URL ?? '/assets').trim().replace(/\/+$/, '');

export const cookieDomain = (process.env.COOKIE_DOMAIN ?? '').trim() || undefined;
