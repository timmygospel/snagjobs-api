import { Job } from '../../domain/Job';
import { IJobRepository } from '../../repositories/IJobRepository';

/**
 * ListMyJobsUseCase
 *
 * Returns all jobs posted by the authenticated customer, ordered newest first.
 * Returns an empty array if the customer has not posted any jobs yet.
 */
export class ListMyJobsUseCase {
  constructor(private readonly jobRepository: IJobRepository) {}

  /**
   * Executes the use case.
   * Returns the customer's jobs.
   */
  async execute(customerId: string): Promise<Job[]> {
    return this.jobRepository.findByCustomerId(customerId);
  }
}
