import pool from '@infra/database/client';
import { ReviewRepository } from './infra/ReviewRepository';
import { JobRepository } from '@modules/jobs/infra/JobRepository';
import { CreateReviewUseCase } from './useCases/createReview/CreateReviewUseCase';

/**
 * Composition root for the reviews module.
 * Wires up the repository and use case, and exports singletons for the controller.
 */
const reviewRepository = new ReviewRepository(pool);
const jobRepository = new JobRepository(pool);

export const createReviewUseCase = new CreateReviewUseCase(reviewRepository, jobRepository);
