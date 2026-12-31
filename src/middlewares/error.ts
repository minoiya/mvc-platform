import type { NextFunction, Request, Response } from 'express';
import { isProduction } from '#config/env';
import type { ApiError } from '#contracts/common';
import { logger } from '#utils/logger';

type RouteArea = 'web' | 'admin' | 'api';

function resolveArea(req: Request): RouteArea {
  if (req.routeArea) {
    return req.routeArea;
  }

  const pathname = req.path || req.originalUrl || '';
  if (pathname.startsWith('/api')) return 'api';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'web';
}

function sendErrorResponse(
  req: Request,
  res: Response,
  statusCode: number,
  code: string,
  title: string,
  message: string
): Response | void {
  const area = resolveArea(req);

  if (area === 'api') {
    const payload: ApiError = {
      success: false,
      error: { code, message },
      requestId: req.requestId,
    };
    return res.status(statusCode).json(payload);
  }

  const view = area === 'admin' ? 'admin/error' : 'web/error';

  return res.status(statusCode).render(view, {
    title,
    pageTitle: title,
    statusCode,
    code,
    message,
    requestId: req.requestId,
    showBreadcrumb: false,
  });
}

/**
 * Handles application errors and delegates response format based on route area.
 */
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): Response | void {
  logger.error({ err, requestId: req.requestId, area: resolveArea(req) }, 'unhandled application error');

  const statusCode = 500;
  const message = isProduction ? 'An unexpected error occurred' : err.message || 'Internal Server Error';

  return sendErrorResponse(req, res, statusCode, 'INTERNAL_SERVER_ERROR', 'Internal Server Error', message);
}

/**
 * Handles requests to undefined routes and delegates response format based on route area.
 */
export function notFoundHandler(req: Request, res: Response): Response | void {
  return sendErrorResponse(
    req,
    res,
    404,
    'ROUTE_NOT_FOUND',
    'Page Not Found',
    `Route ${req.method} ${req.originalUrl} not found`
  );
}
