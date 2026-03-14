import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Creates the messages table.
 *
 * Messages are scoped to a job and sent by either the job's customer or a
 * trader who has expressed interest (or been accepted) on that job.
 * Access control is enforced at the application layer.
 *
 * Messages are immutable once sent – there is no update or delete endpoint.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('messages', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    job_id: {
      type: 'uuid',
      notNull: true,
      references: '"jobs"',
      onDelete: 'CASCADE',
    },
    sender_id: {
      type: 'uuid',
      notNull: true,
      references: '"users"',
      onDelete: 'CASCADE',
    },
    body: {
      type: 'text',
      notNull: true,
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  // Messages are always fetched in chronological order for a given job
  pgm.createIndex('messages', ['job_id', 'created_at']);
}

/**
 * Drops the messages table.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('messages');
}
