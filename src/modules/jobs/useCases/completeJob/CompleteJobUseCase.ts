import { Job } from '../../domain/Job';
import { IJobRepository } from '../../repositories/IJobRepository';
import { ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Marks an accepted job as completed.
 *
 * Rules:
 * - The job must exist.
 * - Only the customer who posted the job may complete it.
 * - The job must currently be in 'accepted' status.
 */
export class CompleteJobUseCase {
  constructor(private readonly jobRepository: IJobRepository) {}

  /**
   * Transitions the job to 'completed' and returns the updated record.
   *
   * @param jobId - The ID of the job to complete.
   * @param customerId - The ID of the authenticated customer.
   */
  async execute(jobId: string, customerId: string): Promise<Job> {
    const job = await this.jobRepository.findById(jobId);

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    if (job.customerId !== customerId) {
      throw new ForbiddenError('Only the customer who posted this job can complete it');
    }

    if (job.status !== 'accepted') {
      throw new ValidationError('Only accepted jobs can be marked as completed');
    }

    return this.jobRepository.updateStatus(jobId, 'completed');
  }
}
