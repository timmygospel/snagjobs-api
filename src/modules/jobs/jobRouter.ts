import { Router } from 'express';
import { authenticate } from '@common/middleware/authenticate';
import { requireRole } from '@common/middleware/requireRole';
import { createJob, getJobById, listMyJobs, expressInterest, acceptJob, completeJob, createReview } from './jobController';

/**
 * Router for the /jobs module.
 *
 * POST   /jobs                – customer creates a job
 * GET    /jobs                – customer lists their own jobs
 * GET    /jobs/:id            – any authenticated user views a job
 * POST   /jobs/:id/interest   – trader expresses interest
 * POST   /jobs/:id/accept     – trader claims the job (atomic)
 */
const router = Router();

// Customer-only routes
router.post('/', authenticate, requireRole('customer'), createJob);
router.get('/', authenticate, requireRole('customer'), listMyJobs);

// Trader-only action routes (must come before /:id to avoid conflicts)
router.post('/:id/interest', authenticate, requireRole('trader'), expressInterest);
router.post('/:id/accept', authenticate, requireRole('trader'), acceptJob);

// Customer-only job lifecycle routes
router.post('/:id/complete', authenticate, requireRole('customer'), completeJob);
router.post('/:id/review', authenticate, requireRole('customer'), createReview);

// Any authenticated user can view a specific job
router.get('/:id', authenticate, getJobById);

export default router;
