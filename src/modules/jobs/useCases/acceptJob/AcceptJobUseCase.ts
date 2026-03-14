import { Job } from '../../domain/Job';
import { IJobRepository } from '../../repositories/IJobRepository';
import { IJobInterestRepository } from '../../repositories/IJobInterestRepository';
import { ForbiddenError, NotFoundError } from '@common/errors/AppError';

/**
 * AcceptJobUseCase
 *
 * Allows a trader to claim an open job they have previously expressed interest in.
 * The acceptance is atomic: a PostgreSQL transaction locks the job row so that
 * only one trader can succeed even under concurrent requests.
 *
 * On success:
 *   - jobs.status → 'accepted'
 *   - jobs.accepted_trader_id → traderUserId
 *   - This trader's job_interest.status → 'accepted'
 *   - All other traders' job_interest.status → 'rejected'
 *
 * Throws:
 *   NotFoundError   – the job does not exist
 *   ForbiddenError  – the trader has not expressed interest in this job
 *   ValidationError – the job is no longer open (thrown by the repository transaction)
 */
export class AcceptJobUseCase {
  constructor(
    private readonly jobRepository: IJobRepository,
    private readonly jobInterestRepository: IJobInterestRepository,
  ) {}

  /**
   * Executes the use case.
   * Returns the updated Job after the transaction commits.
   */
  async execute(jobId: string, traderUserId: string): Promise<Job> {
    // Verify the job exists
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // The trader must have expressed interest before they can accept
    const interest = await this.jobInterestRepository.findByJobAndTrader(jobId, traderUserId);
    if (!interest) {
      throw new ForbiddenError('You must express interest in a job before accepting it');
    }

    // Run the atomic accept transaction (locks job row, updates both tables)
    await this.jobInterestRepository.acceptJob(jobId, traderUserId);

    // Fetch and return the updated job
    const updated = await this.jobRepository.findById(jobId);
    return updated!;
  }
}
