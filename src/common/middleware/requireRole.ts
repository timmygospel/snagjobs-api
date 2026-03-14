import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@modules/users/domain/User';

/**
 * requireRole – role guard middleware factory.
 *
 * Returns a middleware that allows the request to proceed only if the
 * authenticated user holds one of the specified roles.
 *
 * Must be placed after the authenticate middleware in the route chain, as it
 * depends on req.user being set.
 *
 * Usage:
 *   router.post('/trader/profile', authenticate, requireRole('trader'), handler)
 *   router.get('/admin/users', authenticate, requireRole('admin'), handler)
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      // Should not happen if authenticate runs first, but guard defensively
      res.status(401).json({ message: 'Unauthenticated' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden: insufficient role' });
      return;
    }

    next();
  };
}
