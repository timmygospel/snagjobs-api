import { Router } from 'express';
import { getHealth } from './healthController';

/**
 * Router for the /health module.
 * Mounted at /health in app.ts.
 *
 * GET /health – returns API and database health status
 */
const router = Router();

router.get('/', getHealth);

export default router;
