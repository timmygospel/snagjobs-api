import { Pool, PoolClient } from 'pg';
import { Review } from '../domain/Review';
import { CreateReviewData, IReviewRepository } from '../repositories/IReviewRepository';

/**
 * PostgreSQL implementation of IReviewRepository.
 *
 * create() runs inside a transaction so the review insert and the trader
 * profile rating update are always applied together.
 */
export class ReviewRepository implements IReviewRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw database row to the Review domain object.
   */
  private mapRow(row: Record<string, unknown>): Review {
    return {
      id: row.id as string,
      jobId: row.job_id as string,
      traderId: row.trader_id as string,
      customerId: row.customer_id as string,
      rating: row.rating as number,
      text: row.text as string | null,
      createdAt: row.created_at as Date,
    };
  }

  /**
   * Finds the review for a specific job.
   * Returns null if the job has not been reviewed yet.
   */
  async findByJobId(jobId: string): Promise<Review | null> {
    const result = await this.pool.query(
      'SELECT * FROM reviews WHERE job_id = $1 LIMIT 1',
      [jobId],
    );

    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  /**
   * Inserts the review and refreshes the trader's rating_avg and review_count
   * in a single transaction. Returns the created review.
   */
  async create(data: CreateReviewData): Promise<Review> {
    const client: PoolClient = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const reviewResult = await client.query(
        `INSERT INTO reviews (job_id, trader_id, customer_id, rating, text)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [data.jobId, data.traderId, data.customerId, data.rating, data.text],
      );

      // Recompute rating_avg and review_count from the live data so the
      // aggregate is always consistent, even if rows were deleted.
      await client.query(
        `UPDATE trader_profiles
         SET rating_avg  = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE trader_id = $1),
             review_count = (SELECT COUNT(*) FROM reviews WHERE trader_id = $1),
             updated_at  = now()
         WHERE user_id = $1`,
        [data.traderId],
      );

      await client.query('COMMIT');

      return this.mapRow(reviewResult.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
