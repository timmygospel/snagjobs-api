import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Creates the jobs table.
 *
 * When a customer posts a job, the postcode is geocoded to lat/lng at write
 * time and stored internally for matching. Coordinates are never returned in
 * API responses.
 *
 * budget_cap is constrained to a maximum of £50 at the database level as a
 * safety net in addition to the application-layer validation.
 *
 * status flows: open → accepted → completed (or cancelled at any point).
 * accepted_trader_id is null until a trader claims the job.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('jobs', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    customer_id: {
      type: 'uuid',
      notNull: true,
      references: '"users"',
      onDelete: 'CASCADE',
    },
    trade_type: {
      type: 'text',
      notNull: true,
    },
    title: {
      type: 'text',
      notNull: true,
    },
    description: {
      type: 'text',
      notNull: true,
    },
    postcode: {
      type: 'text',
      notNull: true,
    },
    // Geocoded coordinates – internal only, never exposed in API responses
    lat: { type: 'numeric' },
    lng: { type: 'numeric' },
    budget_cap: {
      type: 'numeric',
      notNull: true,
    },
    status: {
      type: 'text',
      notNull: true,
      default: "'open'",
    },
    accepted_trader_id: {
      type: 'uuid',
      references: '"users"',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addConstraint(
    'jobs',
    'jobs_status_check',
    `CHECK (status IN ('open', 'accepted', 'completed', 'cancelled'))`,
  );

  pgm.addConstraint(
    'jobs',
    'jobs_budget_cap_check',
    `CHECK (budget_cap > 0 AND budget_cap <= 50)`,
  );

  // Speed up lookups by customer (GET /jobs?mine=true) and by status (matching)
  pgm.createIndex('jobs', 'customer_id');
  pgm.createIndex('jobs', 'status');
  pgm.createIndex('jobs', ['trade_type', 'status']);
}

/**
 * Drops the jobs table and its indexes.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('jobs');
}
