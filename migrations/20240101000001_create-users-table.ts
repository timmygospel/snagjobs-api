import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Creates the users table.
 *
 * Each user record is created (or looked up) when an OAuth bearer token
 * is first seen. The oauth_subject column stores the `sub` claim from the
 * token and is the stable identifier that links an external identity to an
 * internal user row.
 *
 * role is constrained to one of: customer | trader | admin
 * Defaults to 'customer' so new sign-ups land in the correct role unless
 * the application explicitly sets another.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('users', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    oauth_subject: {
      type: 'text',
      notNull: true,
      unique: true,
    },
    role: {
      type: 'text',
      notNull: true,
      default: 'customer',
    },
    email: {
      type: 'text',
      notNull: true,
    },
    name: {
      type: 'text',
      notNull: true,
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  // Enforce the allowed role values at the database level
  pgm.addConstraint('users', 'users_role_check', `CHECK (role IN ('customer', 'trader', 'admin'))`);
}

/**
 * Drops the users table and its constraints.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('users');
}
