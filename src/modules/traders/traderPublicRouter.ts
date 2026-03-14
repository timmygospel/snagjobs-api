import { Router } from 'express';
import { getTraderPublicProfile } from './traderPublicController';

/**
 * Public router for trader profiles.
 * No authentication is required – these endpoints are read-only
 * and safe to expose to unauthenticated visitors.
 *
 * GET /traders/:id – view a trader's public profile and rating
 */
const router = Router();

router.get('/:id', getTraderPublicProfile);

export default router;
