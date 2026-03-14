import { Pool } from 'pg';
import { TraderProfile } from '../domain/TraderProfile';
import {
  CreateTraderProfileData,
  ITraderProfileRepository,
  UpdateTraderProfileData,
} from '../repositories/ITraderProfileRepository';

/**
 * PostgreSQL implementation of ITraderProfileRepository.
 */
export class TraderProfileRepository implements ITraderProfileRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw database row (snake_case) to the TraderProfile domain object.
   * lat and lng are intentionally excluded from the domain type because
   * they are internal matching fields and must never appear in API responses.
   */
  private mapRow(row: Record<string, unknown>): TraderProfile {
    return {
      id: row.id as string,
      userId: row.user_id as string,
      tradeType: row.trade_type as string,
      serviceMode: row.service_mode as TraderProfile['serviceMode'],
      basePostcode: row.base_postcode as string | null,
      radiusKm: row.radius_km !== null ? parseFloat(row.radius_km as string) : null,
      postcodes: (row.postcodes as string[]) ?? [],
      availableNow: row.available_now as boolean,
      eveningsOnly: row.evenings_only as boolean,
      ratingAvg: parseFloat(row.rating_avg as string),
      reviewCount: row.review_count as number,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    };
  }

  /**
   * Retrieves the trader profile for the given user.
   * Returns null if no profile has been created yet.
   */
  async findByUserId(userId: string): Promise<TraderProfile | null> {
    const result = await this.pool.query(
      'SELECT * FROM trader_profiles WHERE user_id = $1 LIMIT 1',
      [userId],
    );

    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  /**
   * Inserts a new trader profile and returns the created record.
   */
  async create(data: CreateTraderProfileData): Promise<TraderProfile> {
    const result = await this.pool.query(
      `INSERT INTO trader_profiles
         (user_id, trade_type, service_mode, base_postcode, radius_km, lat, lng, postcodes, available_now, evenings_only)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        data.userId,
        data.tradeType,
        data.serviceMode,
        data.basePostcode,
        data.radiusKm,
        data.lat,
        data.lng,
        data.postcodes,
        data.availableNow,
        data.eveningsOnly,
      ],
    );

    return this.mapRow(result.rows[0]);
  }

  /**
   * Applies a partial update using a dynamic SET clause.
   * Only columns with defined values are included in the query.
   * updated_at is always refreshed.
   */
  async update(userId: string, data: UpdateTraderProfileData): Promise<TraderProfile> {
    // Build SET clause dynamically from provided fields
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    const addField = (column: string, value: unknown): void => {
      fields.push(`${column} = $${paramIndex++}`);
      values.push(value);
    };

    if (data.tradeType !== undefined) addField('trade_type', data.tradeType);
    if (data.serviceMode !== undefined) addField('service_mode', data.serviceMode);
    if (data.basePostcode !== undefined) addField('base_postcode', data.basePostcode);
    if (data.radiusKm !== undefined) addField('radius_km', data.radiusKm);
    if (data.lat !== undefined) addField('lat', data.lat);
    if (data.lng !== undefined) addField('lng', data.lng);
    if (data.postcodes !== undefined) addField('postcodes', data.postcodes);
    if (data.availableNow !== undefined) addField('available_now', data.availableNow);
    if (data.eveningsOnly !== undefined) addField('evenings_only', data.eveningsOnly);

    // Always bump updated_at
    fields.push(`updated_at = now()`);

    values.push(userId);

    const result = await this.pool.query(
      `UPDATE trader_profiles SET ${fields.join(', ')} WHERE user_id = $${paramIndex} RETURNING *`,
      values,
    );

    return this.mapRow(result.rows[0]);
  }
}
