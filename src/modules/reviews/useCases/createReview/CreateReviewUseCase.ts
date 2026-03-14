import { Review } from '../../domain/Review';
import { IReviewRepository } from '../../repositories/IReviewRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { ForbiddenError, NotFoundError, ValidationError, ConflictError } from '@common/errors/AppError';

/**
 * Creates a review for a completed job.
 *
 * Rules:
 * - The job must exist.
 * - Only the customer who posted the job may leave a review.
 * - The job must be in 'completed' status.
 * - Only one review is allowed per job.
 * - rating must be an integer between 1 and 5 inclusive.
 */
export class CreateReviewUseCase {
  constructor(
    private readonly reviewRepository: IReviewRepository,
    private readonly jobRepository: IJobRepository,
  ) {}

  /**
   * Validates business rules and persists the review.
   * Also atomically updates the trader's rating_avg and review_count.
   *
   * @param jobId - The ID of the completed job being reviewed.
   * @param customerId - The ID of the authenticated customer.
   * @param rating - Integer score 1–5.
   * @param text - Optional free-text comment.
   */
  async execute(
    jobId: string,
    customerId: string,
    rating: number,
    text: string | null,
  ): Promise<Review> {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new ValidationError('Rating must be an integer between 1 and 5');
    }

    const job = await this.jobRepository.findById(jobId);

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    if (job.customerId !== customerId) {
      throw new ForbiddenError('Only the customer who posted this job can leave a review');
    }

    if (job.status !== 'completed') {
      throw new ValidationError('Only completed jobs can be reviewed');
    }

    const existing = await this.reviewRepository.findByJobId(jobId);

    if (existing) {
      throw new ConflictError('A review has already been submitted for this job');
    }

    return this.reviewRepository.create({
      jobId,
      traderId: job.acceptedTraderId!,
      customerId,
      rating,
      text,
    });
  }
}
