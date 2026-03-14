import { Request, Response } from 'express';

/**
 * Handles GET /me
 *
 * Returns the authenticated user's profile from req.user.
 * The authenticate middleware guarantees req.user is set before this runs.
 *
 * oauthSubject is intentionally omitted from the response – it is an
 * internal implementation detail and should not be exposed to clients.
 */
export function getMe(req: Request, res: Response): void {
  const user = req.user!;

  res.status(200).json({
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  });
}
