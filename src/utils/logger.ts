import path from 'node:path';
import pino from 'pino';
import { isProduction, isTest } from '#config/env';
import { logDir, logLevel, logRetentionDays } from '#config/logger';

function createLogger(): pino.Logger {
  if (isTest) {
    return pino({ enabled: false });
  }

  const targets: pino.TransportTargetOptions[] = [
    {
      target: 'pino-roll',
      level: logLevel,
      options: {
        file: path.join(logDir, 'app'),
        frequency: 'daily',
        extension: '.log',
        dateFormat: 'yyyy-MM-dd',
        mkdir: true,
        limit: {
          count: logRetentionDays,
        },
      },
    },
  ];

  if (isProduction) {
    targets.push({
      target: 'pino/file',
      level: logLevel,
      options: { destination: 1 },
    });
  } else {
    targets.push({
      target: 'pino-pretty',
      level: logLevel,
      options: {
        colorize: true,
        translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
        ignore: 'pid,hostname',
      },
    });
  }

  return pino(
    {
      level: logLevel,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.body.password',
          'req.body.newPassword',
          'req.body.newPasswordConfirm',
          'req.body.refreshToken',
        ],
        censor: '[REDACTED]',
      },
    },
    pino.transport({ targets })
  );
}

export const logger = createLogger();
