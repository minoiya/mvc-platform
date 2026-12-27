import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { corsOrigin } from '#config/env';
import { requestId } from '#middlewares/common';
import { errorHandler, notFoundHandler } from '#middlewares/error';
import authRouter from '#routes/auth';
import usersRouter from '#routes/users';
import * as defaultAuthService from '#services/auth';
import * as defaultUserService from '#services/user';
import { logger } from '#utils/logger';

export interface AppServices {
  authService: typeof defaultAuthService;
  userService: typeof defaultUserService;
}

export function createApp(services?: Partial<AppServices>): Express {
  const app = express();

  app.locals.services = {
    authService: services?.authService ?? defaultAuthService,
    userService: services?.userService ?? defaultUserService,
  } satisfies AppServices;

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
    })
  );

  app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok' }, requestId: req.requestId });
  });

  app.use('/v1/auth', authRouter);
  app.use('/v1/users', usersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
