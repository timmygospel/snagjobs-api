import { MigrationBuilder } from 'node-pg-migrate';

/**
 * Creates the reviews table.
 *
 * Each row captures a customer's rating (1–5) and optional text for a completed
 * job. The UNIQUE constraint on job_id enforces the one-review-per-job rule.
 * The rating_avg and review_count columns on trader_profiles are updated
 * atomically by ReviewRepository whenever a new review is inserted.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('reviews', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    /** Enforces one review per job */
    job_id: {
      type: 'uuid',
      notNull: true,
      unique: true,
      references: 'jobs(id)',
      onDelete: 'CASCADE',
    },
    trader_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    customer_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    rating: {
      type: 'smallint',
      notNull: true,
      check: 'rating >= 1 AND rating <= 5',
    },
    text: { type: 'text' },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createIndex('reviews', 'trader_id');
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('reviews');
}
