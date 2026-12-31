import type { NextFunction, Request, Response } from 'express';
import { jwtVerify } from 'jose';
import { jwtAccessSecret } from '#config/security';
import type { ApiError } from '#contracts/common';

const accessSecretKey = new TextEncoder().encode(jwtAccessSecret);
export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

function parseCookies(cookieHeader?: string): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;

    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;

    try {
      cookies.set(key, decodeURIComponent(rawValue));
    } catch {
      cookies.set(key, rawValue);
    }
  }

  return cookies;
}

function extractAccessToken(req: Request): string | null {
  // 1. Check HttpOnly cookie first
  const cookies = parseCookies(req.get('cookie'));
  const cookieToken = cookies.get(ACCESS_TOKEN_COOKIE);

  if (cookieToken) {
    return cookieToken;
  }

  // 2. Fallback to Authorization: Bearer <token> header
  const header = req.get('authorization');
  if (header && header.startsWith('Bearer ')) {
    const bearerToken = header.slice('Bearer '.length).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  return null;
}

async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, accessSecretKey);
  const sub = typeof payload.sub === 'string' ? payload.sub : '';
  const fullName = typeof payload.fullName === 'string' ? payload.fullName : '';
  const username = typeof payload.username === 'string' ? payload.username : '';
  const isAdmin = payload.isAdmin === true;

  if (!sub || !username || payload.type !== 'access') {
    throw new Error('Invalid token claims');
  }

  return { id: sub, fullName, username, isAdmin };
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);

  if (!token) {
    const payload: ApiError = {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing authentication token',
      },
      requestId: req.requestId,
    };
    res.status(401).json(payload);
    return;
  }

  try {
    req.user = await verifyAccessToken(token);
    next();
  } catch {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Access token is invalid or expired',
      },
      requestId: req.requestId,
    };
    res.status(401).json(errorPayload);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    const payload: ApiError = {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
      requestId: req.requestId,
    };
    res.status(401).json(payload);
    return;
  }

  if (req.user.isAdmin !== true) {
    const payload: ApiError = {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Admin privileges required',
      },
      requestId: req.requestId,
    };
    res.status(403).json(payload);
    return;
  }

  next();
}

export async function requireAdminPage(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);
  const signInUrl = req.baseUrl === '/admin' ? '/admin/auth/sign-in' : '/auth/sign-in';

  if (!token) {
    res.redirect(signInUrl);
    return;
  }

  try {
    const user = await verifyAccessToken(token);
    if (!user.isAdmin) {
      res.redirect(signInUrl);
      return;
    }

    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch {
    res.redirect(signInUrl);
  }
}

export async function attachCurrentUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);

  if (!token) {
    next();
    return;
  }

  try {
    const user = await verifyAccessToken(token);
    req.user = user;
    res.locals.currentUser = user;
  } catch {
    // Ignore invalid/expired token for optional auth on public pages
  }

  next();
}

export async function redirectIfAuthenticated(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);

  if (!token) {
    next();
    return;
  }

  try {
    const user = await verifyAccessToken(token);
    req.user = user;
    res.redirect('/');
    return;
  } catch {
    // Ignore invalid or expired token and allow access to the auth page
  }

  next();
}

export async function redirectIfAdminAuthenticated(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);

  if (!token) {
    next();
    return;
  }

  try {
    const user = await verifyAccessToken(token);
    if (user.isAdmin) {
      const adminHome = req.baseUrl === '/admin' ? '/admin' : '/';
      res.redirect(adminHome);
      return;
    }
  } catch {
    // Ignore invalid or expired token and allow access to the admin auth page
  }

  next();
}
