import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export type RouteArea = 'web' | 'admin' | 'api';

export function requestId(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.get('x-request-id')?.trim();
  const id = incomingId && incomingId.length > 0 ? incomingId : randomUUID();

  req.requestId = id;
  res.setHeader('x-request-id', id);
  next();
}

export function setRouteArea(area: RouteArea, options?: { onlyIfUnset?: boolean }): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!options?.onlyIfUnset || !req.routeArea) {
      req.routeArea = area;
    }

    next();
  };
}

export function setAdminBasePath(req: Request, res: Response, next: NextFunction): void {
  // When mounted at /admin, req.baseUrl is '/admin'. When accessed via subdomain, req.baseUrl is ''.
  res.locals.adminBasePath = req.baseUrl || '';
  next();
}
