import type { NextFunction, Request, Response, Router } from 'express';
import { adminSubdomain, apiSubdomain } from '#config/env';

interface SubdomainRouters {
  admin: Router;
  api: Router;
}

function getSubdomain(hostname: string): string | null {
  const host = hostname.toLowerCase();
  const parts = host.split('.');

  // Example: admin.example.com -> parts[0] = "admin"
  //          admin.localhost   -> parts[0] = "admin"
  if (parts.length < 2) return null;

  // Ignore IP addresses (e.g., 127.0.0.1)
  if (/^\d+$/.test(parts[parts.length - 1])) return null;

  return parts[0] ?? null;
}

export function subdomainRouter(routers: SubdomainRouters) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const sub = getSubdomain(req.hostname);

    if (sub && sub === adminSubdomain) {
      req.routeArea = 'admin';
      routers.admin(req, res, next);
      return;
    }

    if (sub && sub === apiSubdomain) {
      req.routeArea = 'api';
      routers.api(req, res, next);
      return;
    }

    next();
  };
}
