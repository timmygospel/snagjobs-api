import { Router } from 'express';
import { authenticate } from '@common/middleware/authenticate';
import { requireRole } from '@common/middleware/requireRole';
import { listTraderJobs } from './jobController';

/**
 * Router for the /trader/jobs endpoint.
 * Mounted separately from traderRouter (which handles /trader/profile)
 * to keep the profile and job-pipeline concerns decoupled.
 *
 * GET /trader/jobs – trader views all jobs they have expressed interest in
 */
const router = Router();

router.get('/', authenticate, requireRole('trader'), listTraderJobs);

export default router;
