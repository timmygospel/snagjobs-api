import { Router } from 'express';
import { authenticate } from '@common/middleware/authenticate';
import { requireRole } from '@common/middleware/requireRole';
import { createProfile, getProfile, updateProfile } from './traderController';

/**
 * Router for the /trader/profile module.
 * All routes require a valid bearer token and trader role.
 *
 * POST   /trader/profile  – create profile
 * GET    /trader/profile  – get own profile
 * PATCH  /trader/profile  – update own profile
 */
const router = Router();

router.post('/', authenticate, requireRole('trader'), createProfile);
router.get('/', authenticate, requireRole('trader'), getProfile);
router.patch('/', authenticate, requireRole('trader'), updateProfile);

export default router;
