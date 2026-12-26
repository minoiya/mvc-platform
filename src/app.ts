import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { corsOrigin } from '#config/env';
import { requestId } from '#middlewares/common';
import { errorHandler, notFoundHandler } from '#middlewares/error';
import authRouter from '#routes/auth';
import usersRouter from '#routes/users';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(requestId);

  app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok' }, requestId: req.requestId });
  });

  app.use('/v1/auth', authRouter);
  app.use('/v1/users', usersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
