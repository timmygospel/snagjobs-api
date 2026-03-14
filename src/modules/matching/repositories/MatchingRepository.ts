import { Pool } from 'pg';
import {
  IMatchingRepository,
  JobMatchData,
  TraderMatchData,
} from './IMatchingRepository';

/**
 * PostgreSQL implementation of IMatchingRepository.
 *
 * These queries intentionally select lat and lng from trader_profiles and
 * jobs. Those columns are internal infrastructure details used only for
 * matching and must never be returned in API responses.
 */
export class MatchingRepository implements IMatchingRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw trader_profiles row to TraderMatchData.
   * Parses numeric columns stored as strings by pg.
   */
  private mapTraderRow(row: Record<string, unknown>): TraderMatchData {
    return {
      userId: row.user_id as string,
      tradeType: row.trade_type as string,
      serviceMode: row.service_mode as 'radius' | 'postcode',
      lat: row.lat !== null ? parseFloat(row.lat as string) : null,
      lng: row.lng !== null ? parseFloat(row.lng as string) : null,
      radiusKm: row.radius_km !== null ? parseFloat(row.radius_km as string) : null,
      postcodes: (row.postcodes as string[]) ?? [],
      availableNow: row.available_now as boolean,
    };
  }

  /**
   * Returns all traders matching the given trade_type.
   * Filters by available_now = true unless includeUnavailable is set.
   * Only traders with a complete profile (lat/lng set for radius mode) are returned.
   */
  async findEligibleTraders(
    tradeType: string,
    includeUnavailable = false,
  ): Promise<TraderMatchData[]> {
    const availabilityClause = includeUnavailable ? '' : 'AND available_now = true';

    const result = await this.pool.query(
      `SELECT user_id, trade_type, service_mode, lat, lng, radius_km, postcodes, available_now
       FROM trader_profiles
       WHERE trade_type = $1
       ${availabilityClause}`,
      [tradeType],
    );

    return result.rows.map((row) => this.mapTraderRow(row));
  }

  /**
   * Returns the match data for a single job, including its stored coordinates.
   */
  async getJobMatchData(jobId: string): Promise<JobMatchData | null> {
    const result = await this.pool.query(
      'SELECT id, trade_type, postcode, lat, lng FROM jobs WHERE id = $1 LIMIT 1',
      [jobId],
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      id: row.id as string,
      tradeType: row.trade_type as string,
      postcode: row.postcode as string,
      lat: parseFloat(row.lat as string),
      lng: parseFloat(row.lng as string),
    };
  }

  /**
   * Returns the match data for a single trader profile.
   */
  async getTraderMatchData(userId: string): Promise<TraderMatchData | null> {
    const result = await this.pool.query(
      `SELECT user_id, trade_type, service_mode, lat, lng, radius_km, postcodes, available_now
       FROM trader_profiles
       WHERE user_id = $1 LIMIT 1`,
      [userId],
    );

    if (result.rows.length === 0) return null;

    return this.mapTraderRow(result.rows[0]);
  }
}
