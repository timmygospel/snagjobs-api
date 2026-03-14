import { Pool } from 'pg';
import { CachedPostcode, IPostcodeCacheRepository } from './IPostcodeCacheRepository';

/**
 * PostgreSQL implementation of IPostcodeCacheRepository.
 * All postcodes are stored normalised (uppercase, no spaces) so lookups are
 * always consistent regardless of how the caller formatted the postcode.
 */
export class PostcodeCacheRepository implements IPostcodeCacheRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Normalises a postcode to the canonical cache key format.
   */
  private normalise(postcode: string): string {
    return postcode.replace(/\s+/g, '').toUpperCase();
  }

  /**
   * Looks up a postcode in the cache.
   * Returns the cached entry or null if not found.
   */
  async find(postcode: string): Promise<CachedPostcode | null> {
    const key = this.normalise(postcode);
    const result = await this.pool.query(
      'SELECT * FROM postcode_cache WHERE postcode = $1 LIMIT 1',
      [key],
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      postcode: row.postcode as string,
      lat: parseFloat(row.lat),
      lng: parseFloat(row.lng),
      cachedAt: row.cached_at as Date,
    };
  }

  /**
   * Inserts or updates a postcode cache entry.
   * ON CONFLICT handles the case where the same postcode is geocoded twice
   * concurrently and ensures no duplicate rows are created.
   */
  async save(entry: { postcode: string; lat: number; lng: number }): Promise<void> {
    const key = this.normalise(entry.postcode);
    await this.pool.query(
      `INSERT INTO postcode_cache (postcode, lat, lng)
       VALUES ($1, $2, $3)
       ON CONFLICT (postcode) DO UPDATE SET lat = $2, lng = $3, cached_at = now()`,
      [key, entry.lat, entry.lng],
    );
  }
}
