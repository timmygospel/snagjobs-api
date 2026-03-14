import { Pool } from 'pg';
import { JobInterest } from '../domain/JobInterest';
import { IJobInterestRepository, TraderJobView } from '../repositories/IJobInterestRepository';
import { ValidationError } from '@common/errors/AppError';

/**
 * PostgreSQL implementation of IJobInterestRepository.
 */
export class JobInterestRepository implements IJobInterestRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw job_interest row to the JobInterest domain object.
   */
  private mapInterestRow(row: Record<string, unknown>): JobInterest {
    return {
      id: row.id as string,
      jobId: row.job_id as string,
      traderId: row.trader_id as string,
      status: row.status as JobInterest['status'],
      createdAt: row.created_at as Date,
    };
  }

  /**
   * Maps a joined job + interest row to a TraderJobView.
   */
  private mapTraderJobViewRow(row: Record<string, unknown>): TraderJobView {
    return {
      jobId: row.job_id as string,
      title: row.title as string,
      tradeType: row.trade_type as string,
      description: row.description as string,
      postcode: row.postcode as string,
      budgetCap: parseFloat(row.budget_cap as string),
      jobStatus: row.job_status as TraderJobView['jobStatus'],
      acceptedTraderId: row.accepted_trader_id as string | null,
      customerId: row.customer_id as string,
      jobCreatedAt: row.job_created_at as Date,
      interestStatus: row.interest_status as TraderJobView['interestStatus'],
      interestCreatedAt: row.interest_created_at as Date,
    };
  }

  /**
   * Finds the interest record for a specific trader on a specific job.
   */
  async findByJobAndTrader(jobId: string, traderId: string): Promise<JobInterest | null> {
    const result = await this.pool.query(
      'SELECT * FROM job_interest WHERE job_id = $1 AND trader_id = $2 LIMIT 1',
      [jobId, traderId],
    );

    if (result.rows.length === 0) return null;
    return this.mapInterestRow(result.rows[0]);
  }

  /**
   * Returns a joined view of all jobs the trader has expressed interest in,
   * newest interest first.
   */
  async findTraderJobViews(traderId: string): Promise<TraderJobView[]> {
    const result = await this.pool.query(
      `SELECT
         ji.job_id,
         j.title,
         j.trade_type,
         j.description,
         j.postcode,
         j.budget_cap,
         j.status        AS job_status,
         j.accepted_trader_id,
         j.customer_id,
         j.created_at    AS job_created_at,
         ji.status       AS interest_status,
         ji.created_at   AS interest_created_at
       FROM job_interest ji
       JOIN jobs j ON ji.job_id = j.id
       WHERE ji.trader_id = $1
       ORDER BY ji.created_at DESC`,
      [traderId],
    );

    return result.rows.map((row) => this.mapTraderJobViewRow(row));
  }

  /**
   * Inserts a new interest record with the default status of 'interested'.
   */
  async create(data: { jobId: string; traderId: string }): Promise<JobInterest> {
    const result = await this.pool.query(
      `INSERT INTO job_interest (job_id, trader_id)
       VALUES ($1, $2)
       RETURNING *`,
      [data.jobId, data.traderId],
    );

    return this.mapInterestRow(result.rows[0]);
  }

  /**
   * Runs the job-acceptance transaction.
   *
   * Uses SELECT FOR UPDATE to lock the job row so that concurrent accept
   * requests are serialised and only one can succeed.
   *
   * Throws ValidationError if the job is no longer open by the time the
   * lock is acquired (i.e. another trader got there first).
   */
  async acceptJob(jobId: string, traderId: string): Promise<void> {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // Lock the job row; this blocks until any concurrent transaction releases it
      const jobResult = await client.query(
        `SELECT id, status FROM jobs WHERE id = $1 FOR UPDATE`,
        [jobId],
      );

      const job = jobResult.rows[0];

      if (!job || job.status !== 'open') {
        await client.query('ROLLBACK');
        throw new ValidationError('Job is no longer available for acceptance');
      }

      // Claim the job
      await client.query(
        `UPDATE jobs
         SET status = 'accepted', accepted_trader_id = $2
         WHERE id = $1`,
        [jobId, traderId],
      );

      // Mark this trader's interest as accepted
      await client.query(
        `UPDATE job_interest SET status = 'accepted'
         WHERE job_id = $1 AND trader_id = $2`,
        [jobId, traderId],
      );

      // Reject all other traders who expressed interest in this job
      await client.query(
        `UPDATE job_interest SET status = 'rejected'
         WHERE job_id = $1 AND trader_id != $2`,
        [jobId, traderId],
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
