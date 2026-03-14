import { Review } from '../domain/Review';

/**
 * Data needed to insert a new review row.
 */
export interface CreateReviewData {
  jobId: string;
  traderId: string;
  customerId: string;
  rating: number;
  text: string | null;
}

/**
 * Repository interface for the reviews table.
 *
 * create() is responsible for both inserting the review and atomically
 * updating the trader's rating_avg and review_count on trader_profiles
 * within the same transaction.
 */
export interface IReviewRepository {
  /**
   * Returns the review for a given job, or null if none exists yet.
   */
  findByJobId(jobId: string): Promise<Review | null>;

  /**
   * Inserts a new review and atomically refreshes the trader's aggregate
   * rating on trader_profiles. Returns the created review.
   */
  create(data: CreateReviewData): Promise<Review>;
}
