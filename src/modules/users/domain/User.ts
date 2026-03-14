/**
 * The allowed roles a user can hold in the system.
 * - customer  – posts jobs and reviews traders
 * - trader    – accepts jobs and sets their service area
 * - admin     – internal platform administration (future use)
 */
export type UserRole = 'customer' | 'trader' | 'admin';

/**
 * Core user entity.
 * Represents an authenticated identity after their OAuth token has been
 * validated and mapped to an internal record.
 *
 * oauthSubject corresponds to the `sub` claim in the bearer token and is
 * the stable link between an external identity provider and this record.
 */
export interface User {
  id: string;
  oauthSubject: string;
  role: UserRole;
  email: string;
  name: string;
  createdAt: Date;
}
