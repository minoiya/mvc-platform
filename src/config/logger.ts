import { nodeEnv } from './env.js';

export const logDir = (process.env.LOG_DIR ?? 'logs').trim();

export const logLevel = (process.env.LOG_LEVEL ?? (nodeEnv === 'production' ? 'info' : 'debug')).trim();

export const logRetentionDays = Number(process.env.LOG_RETENTION_DAYS ?? '14');
