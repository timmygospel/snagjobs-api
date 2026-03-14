import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Creates the job_interest table.
 *
 * A job_interest row is created when a trader expresses interest in a job.
 * The UNIQUE constraint on (job_id, trader_id) prevents a trader from
 * expressing interest more than once in the same job.
 *
 * Status flow:
 *   interested → accepted  (when the trader claims the job)
 *   interested → rejected  (when another trader claims the job first)
 *
 * When a trader accepts a job the accept runs in a transaction that:
 *   - locks the jobs row (SELECT FOR UPDATE)
 *   - sets jobs.status = 'accepted', jobs.accepted_trader_id = trader
 *   - sets this interest row to 'accepted'
 *   - sets all other interest rows for the same job to 'rejected'
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('job_interest', {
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
    trader_id: {
      type: 'uuid',
      notNull: true,
      references: '"users"',
      onDelete: 'CASCADE',
    },
    status: {
      type: 'text',
      notNull: true,
      default: "'interested'",
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addConstraint(
    'job_interest',
    'job_interest_status_check',
    `CHECK (status IN ('interested', 'accepted', 'rejected'))`,
  );

  // Prevent a trader from expressing interest more than once per job
  pgm.addConstraint(
    'job_interest',
    'job_interest_unique_trader_job',
    'UNIQUE (job_id, trader_id)',
  );

  // Speed up GET /trader/jobs (filter by trader_id)
  pgm.createIndex('job_interest', 'trader_id');
  // Speed up interest lookups by job (e.g. when accepting)
  pgm.createIndex('job_interest', 'job_id');
}

/**
 * Drops the job_interest table.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('job_interest');
}
