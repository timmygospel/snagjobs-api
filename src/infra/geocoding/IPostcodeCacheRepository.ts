import { Coordinates } from './IPostcodeGeocoder';

/**
 * A cached geocoding result stored in the database.
 */
export interface CachedPostcode extends Coordinates {
  postcode: string;
  cachedAt: Date;
}

/**
 * Repository interface for the postcode_cache table.
 * Decouples the GeocodingService from the pg implementation so it can be
 * mocked in use-case tests.
 */
export interface IPostcodeCacheRepository {
  /**
   * Returns the cached coordinates for a postcode, or null if not cached.
   * The postcode key is stored normalised (uppercase, no spaces).
   */
  find(postcode: string): Promise<CachedPostcode | null>;

  /**
   * Saves a geocoded result to the cache.
   * Uses an upsert so duplicate keys are handled gracefully.
   */
  save(entry: { postcode: string; lat: number; lng: number }): Promise<void>;
}
