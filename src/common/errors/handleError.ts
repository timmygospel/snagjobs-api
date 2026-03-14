import { Response } from 'express';
import { AppError } from './AppError';

/**
 * Centralised error-to-HTTP-response mapper for controllers.
 *
 * - If the error is a known AppError, the status code and message are returned as JSON.
 * - Any other error is treated as an unexpected failure and returns 500.
 *
 * Usage in a controller:
 *   try { ... } catch (err) { handleError(res, err); }
 */
export function handleError(res: Response, error: unknown): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  console.error('[Unhandled error]', error);
  res.status(500).json({ message: 'Internal server error' });
}
