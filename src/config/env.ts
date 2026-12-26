const rawPort = (process.env.PORT ?? '3000').trim();
export const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();

export const parsedPort = Number(rawPort);
export const corsOrigin = (process.env.CORS_ORIGIN ?? '*').trim();
export const isProduction = nodeEnv === 'production';
