import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import nunjucks from 'nunjucks';
import { pinoHttp } from 'pino-http';
import { assetUrl, corsOrigin, isProduction, isTest } from '#config/env';
import { requestId, setRouteArea } from '#middlewares/common';
import { errorHandler, notFoundHandler } from '#middlewares/error';
import { subdomainRouter } from '#middlewares/subdomain';
import adminRoutes from '#routes/admin';
import apiRoutes from '#routes/api/index';
import webRoutes from '#routes/web';
import * as defaultAuthService from '#services/auth';
import * as defaultUserService from '#services/user';
import { logger } from '#utils/logger';
import { viteAssets } from '#utils/vite';

export interface AppServices {
  authService: typeof defaultAuthService;
  userService: typeof defaultUserService;
}

export function createApp(services?: Partial<AppServices>): Express {
  const app = express();
  const viewsDir = path.resolve(process.cwd(), 'views');
  const cdnOrigin = /^https?:\/\//i.test(assetUrl) ? new URL(assetUrl).origin : null;
  const STATIC_ASSET_EXT_REGEX = /\.(css|js|mjs|map|ico|png|jpe?g|gif|svg|webp|woff2?|ttf|eot)$/i;

  app.locals.services = {
    authService: services?.authService ?? defaultAuthService,
    userService: services?.userService ?? defaultUserService,
  } satisfies AppServices;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", ...(cdnOrigin ? [cdnOrigin] : [])],
              styleSrc: ["'self'", "'unsafe-inline'", ...(cdnOrigin ? [cdnOrigin] : [])],
              fontSrc: ["'self'", 'data:', ...(cdnOrigin ? [cdnOrigin] : [])],
              imgSrc: ["'self'", 'data:', ...(cdnOrigin ? [cdnOrigin] : [])],
            },
          }
        : false,
    })
  );
  app.use(
    cors({
      origin: corsOrigin === '*' ? true : corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  const nunjucksEnv = nunjucks.configure(viewsDir, {
    autoescape: true,
    express: app,
    noCache: !isProduction,
    watch: !isProduction && !isTest,
  });
  nunjucksEnv.addGlobal('viteAssets', viteAssets);

  app.set('view engine', 'njk');
  app.set('views', viewsDir);

  app.use('/assets', express.static(path.resolve(process.cwd(), 'public/assets')));

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
      autoLogging: {
        ignore: (req) => {
          const url = req.url ?? '';
          const pathname = url.split('?')[0];

          if (pathname === '/health' || pathname === '/favicon.ico') {
            return true;
          }

          if (pathname.startsWith('/assets/')) {
            return true;
          }

          return STATIC_ASSET_EXT_REGEX.test(pathname);
        },
      },
    })
  );

  app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok' }, requestId: req.requestId });
  });

  app.use(subdomainRouter({ admin: adminRoutes, api: apiRoutes }));

  app.use('/api', setRouteArea('api'), apiRoutes);
  app.use('/admin', setRouteArea('admin'), adminRoutes);
  app.use('/', setRouteArea('web', { onlyIfUnset: true }), webRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
