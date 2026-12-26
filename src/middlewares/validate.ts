import type { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import type { ApiError } from '#contracts/common';

export function validateRequest(req: Request, res: Response, next: NextFunction): void {
  const result = validationResult(req);

  if (result.isEmpty()) {
    next();
    return;
  }

  const payload: ApiError = {
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: result.array().map((err) => ({
        field: 'path' in err ? String(err.path) : 'unknown',
        message: String(err.msg),
      })),
    },
    requestId: req.requestId,
  };

  res.status(400).json(payload);
}
