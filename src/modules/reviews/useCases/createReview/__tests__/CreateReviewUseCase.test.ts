import { CreateReviewUseCase } from '../CreateReviewUseCase';
import { IReviewRepository } from '../../../repositories/IReviewRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { Job } from '@modules/jobs/domain/Job';
import { Review } from '../../../domain/Review';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for CreateReviewUseCase.
 */

const completedJob: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Drip',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'completed',
  acceptedTraderId: 'trader-1',
  createdAt: new Date(),
};

const mockReview: Review = {
  id: 'review-1',
  jobId: 'job-1',
  traderId: 'trader-1',
  customerId: 'customer-1',
  rating: 5,
  text: 'Great work!',
  createdAt: new Date(),
};

function buildMockReviewRepo(overrides: Partial<IReviewRepository> = {}): IReviewRepository {
  return {
    findByJobId: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue(mockReview),
    ...overrides,
  };
}

function buildMockJobRepo(jobOverride: Job | null = completedJob): IJobRepository {
  return {
    findById: jest.fn().mockResolvedValue(jobOverride),
    findByCustomerId: jest.fn(),
    create: jest.fn(),
    updateStatus: jest.fn(),
  };
}

describe('CreateReviewUseCase', () => {
  it('creates a review for a completed job', async () => {
    const reviewRepo = buildMockReviewRepo();
    const useCase = new CreateReviewUseCase(reviewRepo, buildMockJobRepo());

    const result = await useCase.execute('job-1', 'customer-1', 5, 'Great work!');

    expect(result.rating).toBe(5);
    expect(result.traderId).toBe('trader-1');
    expect(reviewRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: 'job-1', traderId: 'trader-1', rating: 5 }),
    );
  });

  it('creates a review with null text when no comment is given', async () => {
    const reviewRepo = buildMockReviewRepo();
    const useCase = new CreateReviewUseCase(reviewRepo, buildMockJobRepo());

    await useCase.execute('job-1', 'customer-1', 4, null);

    expect(reviewRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ text: null }),
    );
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const useCase = new CreateReviewUseCase(buildMockReviewRepo(), buildMockJobRepo(null));

    await expect(useCase.execute('missing', 'customer-1', 5, null)).rejects.toThrow(NotFoundError);
  });

  it('throws ForbiddenError when the caller is not the job customer', async () => {
    const useCase = new CreateReviewUseCase(buildMockReviewRepo(), buildMockJobRepo());

    await expect(useCase.execute('job-1', 'stranger', 5, null)).rejects.toThrow(ForbiddenError);
  });

  it('throws ValidationError when the job is not completed', async () => {
    const acceptedJob: Job = { ...completedJob, status: 'accepted' };
    const useCase = new CreateReviewUseCase(
      buildMockReviewRepo(),
      buildMockJobRepo(acceptedJob),
    );

    await expect(useCase.execute('job-1', 'customer-1', 5, null)).rejects.toThrow(ValidationError);
  });

  it('throws ConflictError when the job already has a review', async () => {
    const useCase = new CreateReviewUseCase(
      buildMockReviewRepo({ findByJobId: jest.fn().mockResolvedValue(mockReview) }),
      buildMockJobRepo(),
    );

    await expect(useCase.execute('job-1', 'customer-1', 5, null)).rejects.toThrow(ConflictError);
  });

  it('throws ValidationError when rating is below 1', async () => {
    const useCase = new CreateReviewUseCase(buildMockReviewRepo(), buildMockJobRepo());

    await expect(useCase.execute('job-1', 'customer-1', 0, null)).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when rating is above 5', async () => {
    const useCase = new CreateReviewUseCase(buildMockReviewRepo(), buildMockJobRepo());

    await expect(useCase.execute('job-1', 'customer-1', 6, null)).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when rating is not an integer', async () => {
    const useCase = new CreateReviewUseCase(buildMockReviewRepo(), buildMockJobRepo());

    await expect(useCase.execute('job-1', 'customer-1', 3.5, null)).rejects.toThrow(ValidationError);
  });
});
