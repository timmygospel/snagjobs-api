import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Enables the uuid-ossp PostgreSQL extension.
 * This makes uuid_generate_v4() available for generating UUID primary keys
 * across all tables in the database.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createExtension('uuid-ossp', { ifNotExists: true });
}

/**
 * Drops the uuid-ossp extension.
 * Only runs on migrate:down – safe to drop if no columns depend on it.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropExtension('uuid-ossp', { ifExists: true });
}
