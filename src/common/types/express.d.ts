import { User } from '@modules/users/domain/User';

/**
 * Extends the Express Request interface to include the authenticated user.
 * After the authenticate middleware runs, req.user is guaranteed to be set.
 * Routes that sit behind authenticate can safely access req.user without
 * null checks.
 */
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}
