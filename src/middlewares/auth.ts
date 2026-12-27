import type { NextFunction, Request, Response } from 'express';
import { jwtVerify } from 'jose';
import { jwtAccessSecret } from '#config/security';
import type { ApiError } from '#contracts/common';

const accessSecretKey = new TextEncoder().encode(jwtAccessSecret);

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    const payload: ApiError = {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid authorization header',
      },
      requestId: req.requestId,
    };
    res.status(401).json(payload);
    return;
  }

  const token = header.slice('Bearer '.length).trim();

  try {
    const { payload } = await jwtVerify(token, accessSecretKey);
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    const username = typeof payload.username === 'string' ? payload.username : '';
    const isAdmin = payload.isAdmin === true;

    if (!sub || !username || payload.type !== 'access') {
      throw new Error('Invalid token claims');
    }

    req.user = { id: sub, username, isAdmin };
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
