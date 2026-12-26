import type { Request, Response, NextFunction } from 'express';

/**
 * Handles application errors and returns an HTTP 500 response.
 */
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): Response {
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'Internal Server Error',
    },
    requestId: req.requestId,
  });
}

/**
 * Handles requests to undefined routes.
 *
 * Returns a standardized 404 Not Found JSON response
 * containing the HTTP method, requested URL, and request ID.
 */
export function notFoundHandler(req: Request, res: Response): Response {
  return res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
    requestId: req.requestId,
  });
}
