import { Request, Response } from 'express';
import { checkDatabaseConnection } from '@infra/database/client';

/**
 * Handles GET /health
 *
 * Checks database connectivity and returns the API status.
 * Used by load balancers and monitoring tools to verify the service is alive
 * and able to reach its dependencies.
 *
 * Responses:
 *   200 – API is healthy and database is reachable
 *   503 – Database is unreachable; service is degraded
 */
export async function getHealth(_req: Request, res: Response): Promise<void> {
  try {
    await checkDatabaseConnection();

    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      message: 'Database unavailable',
      timestamp: new Date().toISOString(),
    });
  }
}
