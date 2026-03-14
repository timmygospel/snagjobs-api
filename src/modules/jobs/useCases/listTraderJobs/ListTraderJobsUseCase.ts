import { TraderJobView } from '../../repositories/IJobInterestRepository';
import { IJobInterestRepository } from '../../repositories/IJobInterestRepository';

/**
 * ListTraderJobsUseCase
 *
 * Returns all jobs a trader has expressed interest in, including the
 * current state of their interest record and the job's own status.
 *
 * Used by GET /trader/jobs to give traders a unified view of their pipeline.
 */
export class ListTraderJobsUseCase {
  constructor(private readonly jobInterestRepository: IJobInterestRepository) {}

  /**
   * Executes the use case.
   * Returns the trader's job views ordered by interest date descending.
   */
  async execute(traderUserId: string): Promise<TraderJobView[]> {
    return this.jobInterestRepository.findTraderJobViews(traderUserId);
  }
}
