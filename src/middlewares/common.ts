import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export function requestId(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.get('x-request-id')?.trim();
  const id = incomingId && incomingId.length > 0 ? incomingId : randomUUID();

  req.requestId = id;
  res.setHeader('x-request-id', id);
  next();
}
