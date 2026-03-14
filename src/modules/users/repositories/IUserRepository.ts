import { User } from '../domain/User';

/**
 * Data required to create a new user record.
 * The role defaults to 'customer' at the database level, so it is
 * omitted here unless explicitly provided in the future.
 */
export interface CreateUserData {
  oauthSubject: string;
  email: string;
  name: string;
}

/**
 * Repository interface for the users table.
 * Defines the contract that any data-access implementation must satisfy.
 * The use case layer depends only on this interface, keeping it decoupled
 * from the specific database technology.
 */
export interface IUserRepository {
  /**
   * Finds a user by their OAuth subject claim (`sub` from the JWT).
   * Returns null if no matching record exists.
   */
  findByOAuthSubject(subject: string): Promise<User | null>;

  /**
   * Inserts a new user row and returns the created record.
   */
  create(data: CreateUserData): Promise<User>;
}
