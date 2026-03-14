import { Pool } from 'pg';
import { Job } from '../domain/Job';
import { CreateJobData, IJobRepository } from '../repositories/IJobRepository';
import { JobStatus } from '../domain/Job';

/**
 * PostgreSQL implementation of IJobRepository.
 */
export class JobRepository implements IJobRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw database row (snake_case) to the Job domain object.
   * lat and lng are intentionally excluded – they are internal matching fields.
   */
  private mapRow(row: Record<string, unknown>): Job {
    return {
      id: row.id as string,
      customerId: row.customer_id as string,
      tradeType: row.trade_type as string,
      title: row.title as string,
      description: row.description as string,
      postcode: row.postcode as string,
      budgetCap: parseFloat(row.budget_cap as string),
      status: row.status as Job['status'],
      acceptedTraderId: row.accepted_trader_id as string | null,
      createdAt: row.created_at as Date,
    };
  }

  /**
   * Fetches a job by its UUID primary key.
   * Returns null if not found.
   */
  async findById(id: string): Promise<Job | null> {
    const result = await this.pool.query('SELECT * FROM jobs WHERE id = $1 LIMIT 1', [id]);

    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  /**
   * Returns all jobs belonging to a customer, ordered newest first.
   */
  async findByCustomerId(customerId: string): Promise<Job[]> {
    const result = await this.pool.query(
      'SELECT * FROM jobs WHERE customer_id = $1 ORDER BY created_at DESC',
      [customerId],
    );

    return result.rows.map((row) => this.mapRow(row));
  }

  /**
   * Inserts a new job and returns the created record.
   * lat and lng are stored but excluded from the returned domain object.
   */
  async create(data: CreateJobData): Promise<Job> {
    const result = await this.pool.query(
      `INSERT INTO jobs
         (customer_id, trade_type, title, description, postcode, lat, lng, budget_cap)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.customerId,
        data.tradeType,
        data.title,
        data.description,
        data.postcode,
        data.lat,
        data.lng,
        data.budgetCap,
      ],
    );

    return this.mapRow(result.rows[0]);
  }

  /**
   * Updates the status column for a job and returns the updated record.
   */
  async updateStatus(id: string, status: JobStatus): Promise<Job> {
    const result = await this.pool.query(
      'UPDATE jobs SET status = $1 WHERE id = $2 RETURNING *',
      [status, id],
    );

    return this.mapRow(result.rows[0]);
  }
}
