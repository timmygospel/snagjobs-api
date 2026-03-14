import { JobInterest, InterestStatus } from '../domain/JobInterest';
import { JobStatus } from '../domain/Job';

/**
 * Combined view of a job and the trader's interest in it.
 * Returned by GET /trader/jobs so the trader can see all jobs they are
 * involved in alongside the current state of their interest record.
 */
export interface TraderJobView {
  jobId: string;
  title: string;
  tradeType: string;
  description: string;
  postcode: string;
  budgetCap: number;
  jobStatus: JobStatus;
  acceptedTraderId: string | null;
  customerId: string;
  jobCreatedAt: Date;
  interestStatus: InterestStatus;
  interestCreatedAt: Date;
}

/**
 * Repository interface for the job_interest table.
 */
export interface IJobInterestRepository {
  /**
   * Finds the interest record for a specific trader on a specific job.
   * Returns null if the trader has not expressed interest yet.
   */
  findByJobAndTrader(jobId: string, traderId: string): Promise<JobInterest | null>;

  /**
   * Returns a joined view of all jobs a trader has expressed interest in,
   * ordered by interest created_at descending.
   */
  findTraderJobViews(traderId: string): Promise<TraderJobView[]>;

  /**
   * Creates a new interest record with status 'interested'.
   */
  create(data: { jobId: string; traderId: string }): Promise<JobInterest>;

  /**
   * Atomically accepts a job for the given trader.
   *
   * Runs inside a PostgreSQL transaction that:
   *   1. Locks the job row (SELECT FOR UPDATE) to prevent concurrent accepts
   *   2. Verifies the job is still open
   *   3. Sets jobs.status = 'accepted' and jobs.accepted_trader_id = traderId
   *   4. Sets this trader's interest record to 'accepted'
   *   5. Sets all other interest records for this job to 'rejected'
   *
   * Throws ValidationError if the job is no longer open when the lock is acquired.
   */
  acceptJob(jobId: string, traderId: string): Promise<void>;
}
