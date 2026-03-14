import { MigrationBuilder, ColumnDefinitions } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Creates the trader_profiles and postcode_cache tables.
 *
 * trader_profiles:
 *   Each authenticated trader has at most one profile (enforced by the UNIQUE
 *   constraint on user_id). The profile stores their service area in one of two
 *   modes:
 *     - radius: a base postcode is geocoded to lat/lng at write time; matching
 *               uses Haversine distance <= radius_km.
 *     - postcode: an explicit list of postcodes the trader covers.
 *
 *   lat and lng are stored internally for matching and are never returned
 *   in API responses.
 *
 * postcode_cache:
 *   Caches geocoded lat/lng results so repeated writes for the same postcode
 *   do not trigger additional API calls to postcodes.io.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('trader_profiles', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    user_id: {
      type: 'uuid',
      notNull: true,
      unique: true,
      references: '"users"',
      onDelete: 'CASCADE',
    },
    trade_type: {
      type: 'text',
      notNull: true,
    },
    service_mode: {
      type: 'text',
      notNull: true,
    },
    // Radius mode – base_postcode is geocoded to lat/lng at write time
    base_postcode: { type: 'text' },
    radius_km: { type: 'numeric' },
    lat: { type: 'numeric' },
    lng: { type: 'numeric' },
    // Postcode mode – explicit list of postcodes served
    postcodes: { type: 'text[]', default: "'{}'" },
    available_now: {
      type: 'boolean',
      notNull: true,
      default: true,
    },
    evenings_only: {
      type: 'boolean',
      notNull: true,
      default: false,
    },
    rating_avg: {
      type: 'numeric',
      notNull: true,
      default: 0,
    },
    review_count: {
      type: 'integer',
      notNull: true,
      default: 0,
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addConstraint(
    'trader_profiles',
    'trader_profiles_service_mode_check',
    `CHECK (service_mode IN ('radius', 'postcode'))`,
  );

  pgm.createTable('postcode_cache', {
    postcode: {
      type: 'text',
      primaryKey: true,
    },
    lat: {
      type: 'numeric',
      notNull: true,
    },
    lng: {
      type: 'numeric',
      notNull: true,
    },
    cached_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });
}

/**
 * Drops the trader_profiles and postcode_cache tables.
 */
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('postcode_cache');
  pgm.dropTable('trader_profiles');
}
