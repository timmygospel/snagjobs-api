import { Job } from '../../domain/Job';
import { IJobRepository } from '../../repositories/IJobRepository';
import { NotFoundError } from '@common/errors/AppError';

/**
 * GetJobByIdUseCase
 *
 * Retrieves a single job by its ID.
 * Any authenticated user (customer or trader) may view a job.
 * Throws NotFoundError if the job does not exist.
 */
export class GetJobByIdUseCase {
  constructor(private readonly jobRepository: IJobRepository) {}

  /**
   * Executes the use case.
   * Returns the Job or throws NotFoundError.
   */
  async execute(id: string): Promise<Job> {
    const job = await this.jobRepository.findById(id);

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    return job;
  }
}
