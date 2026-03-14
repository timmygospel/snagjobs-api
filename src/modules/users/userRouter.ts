import { Router } from 'express';
import { authenticate } from '@common/middleware/authenticate';
import { getMe } from './userController';

/**
 * Router for the /me endpoint.
 * All routes here require a valid bearer token.
 *
 * GET /me – returns the current authenticated user's profile
 */
const router = Router();

router.get('/', authenticate, getMe);

export default router;
