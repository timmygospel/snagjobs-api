import { Pool } from 'pg';
import { User } from '../domain/User';
import { CreateUserData, IUserRepository } from '../repositories/IUserRepository';

/**
 * PostgreSQL implementation of IUserRepository.
 * All SQL lives here – the use case layer never touches pg directly.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw database row (snake_case) to the User domain object (camelCase).
   */
  private mapRow(row: Record<string, unknown>): User {
    return {
      id: row.id as string,
      oauthSubject: row.oauth_subject as string,
      role: row.role as User['role'],
      email: row.email as string,
      name: row.name as string,
      createdAt: row.created_at as Date,
    };
  }

  /**
   * Queries the users table for a row matching the given OAuth subject.
   * Returns the mapped User or null if not found.
   */
  async findByOAuthSubject(subject: string): Promise<User | null> {
    const result = await this.pool.query('SELECT * FROM users WHERE oauth_subject = $1 LIMIT 1', [
      subject,
    ]);

    if (result.rows.length === 0) return null;

    return this.mapRow(result.rows[0]);
  }

  /**
   * Inserts a new user row and returns the created record.
   * Role defaults to 'customer' as defined in the database schema.
   */
  async create(data: CreateUserData): Promise<User> {
    const result = await this.pool.query(
      `INSERT INTO users (oauth_subject, email, name)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.oauthSubject, data.email, data.name],
    );

    return this.mapRow(result.rows[0]);
  }
}
