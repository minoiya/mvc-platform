import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { createApp } from '#app';
import { closeDatabase } from '#database/index';
import { tryListeningPort } from '#utils/network';
import { logger } from '#utils/logger';

function createServer(): http.Server | https.Server {
  const app = createApp();

  if (process.env.ENABLE_HTTPS === 'true') {
    const keyFile = process.env.SSL_KEY_FILE;
    const certFile = process.env.SSL_CERT_FILE;

    if (!keyFile || !certFile) {
      throw new Error('SSL_KEY_FILE and SSL_CERT_FILE must be set when ENABLE_HTTPS=true');
    }

    const key = fs.readFileSync(keyFile);
    const cert = fs.readFileSync(certFile);

    return https.createServer({ key, cert }, app);
  }

  return http.createServer(app);
}

function attachShutdownHandlers(server: http.Server | https.Server): void {
  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, 'received shutdown signal, closing server');

    const forceTimer = setTimeout(() => {
      server.closeAllConnections?.();
      void closeDatabase().finally(() => {
        process.exit(1);
      });
    }, 10_000);
    forceTimer.unref();

    server.close((err) => {
      void (async () => {
        try {
          await closeDatabase();
        } catch (dbErr) {
          clearTimeout(forceTimer);
          logger.error({ err: dbErr }, 'error closing database pool');
          process.exit(1);
          return;
        }

        clearTimeout(forceTimer);
        if (err) {
          logger.error({ err }, 'error during server shutdown');
          process.exit(1);
          return;
        }
        process.exit(0);
      })();
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

async function bootstrap(): Promise<void> {
  const startPort = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const chosenPort = await tryListeningPort(startPort);
  const server = createServer();

  attachShutdownHandlers(server);

  server.on('listening', () => {
    logger.info({ port: chosenPort }, 'application started');
  });

  server.listen(chosenPort);
}

void bootstrap();
