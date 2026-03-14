import { ExpressInterestUseCase } from '../ExpressInterestUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { IJobInterestRepository } from '../../../repositories/IJobInterestRepository';
import { MatchingService } from '@modules/matching/MatchingService';
import { Job } from '../../../domain/Job';
import { JobInterest } from '../../../domain/JobInterest';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for ExpressInterestUseCase.
 */

const openJob: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Leaking kitchen tap',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'open',
  acceptedTraderId: null,
  createdAt: new Date(),
};

const interestRecord: JobInterest = {
  id: 'interest-1',
  jobId: 'job-1',
  traderId: 'trader-1',
  status: 'interested',
  createdAt: new Date(),
};

function buildMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return { findById: jest.fn().mockResolvedValue(openJob), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn(), ...overrides };
}

function buildMockInterestRepo(overrides: Partial<IJobInterestRepository> = {}): IJobInterestRepository {
  return {
    findByJobAndTrader: jest.fn().mockResolvedValue(null),
    findTraderJobViews: jest.fn(),
    create: jest.fn().mockResolvedValue(interestRecord),
    acceptJob: jest.fn(),
    ...overrides,
  };
}

function buildMockMatchingService(eligible = true): MatchingService {
  return { isTraderEligible: jest.fn().mockResolvedValue(eligible), findMatchingTraders: jest.fn() } as unknown as MatchingService;
}

describe('ExpressInterestUseCase', () => {
  it('creates an interest record when the trader is eligible', async () => {
    const useCase = new ExpressInterestUseCase(
      buildMockJobRepo(),
      buildMockInterestRepo(),
      buildMockMatchingService(true),
    );

    const result = await useCase.execute({ jobId: 'job-1', traderUserId: 'trader-1' });

    expect(result.status).toBe('interested');
    expect(result.jobId).toBe('job-1');
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const useCase = new ExpressInterestUseCase(
      buildMockJobRepo({ findById: jest.fn().mockResolvedValue(null) }),
      buildMockInterestRepo(),
      buildMockMatchingService(),
    );

    await expect(useCase.execute({ jobId: 'missing', traderUserId: 'trader-1' })).rejects.toThrow(NotFoundError);
  });

  it('throws ValidationError when the job is not open', async () => {
    const acceptedJob: Job = { ...openJob, status: 'accepted' };
    const useCase = new ExpressInterestUseCase(
      buildMockJobRepo({ findById: jest.fn().mockResolvedValue(acceptedJob) }),
      buildMockInterestRepo(),
      buildMockMatchingService(),
    );

    await expect(useCase.execute({ jobId: 'job-1', traderUserId: 'trader-1' })).rejects.toThrow(ValidationError);
  });

  it('throws ForbiddenError when the trader is not eligible', async () => {
    const useCase = new ExpressInterestUseCase(
      buildMockJobRepo(),
      buildMockInterestRepo(),
      buildMockMatchingService(false),
    );

    await expect(useCase.execute({ jobId: 'job-1', traderUserId: 'trader-1' })).rejects.toThrow(ForbiddenError);
  });

  it('throws ConflictError when the trader has already expressed interest', async () => {
    const useCase = new ExpressInterestUseCase(
      buildMockJobRepo(),
      buildMockInterestRepo({ findByJobAndTrader: jest.fn().mockResolvedValue(interestRecord) }),
      buildMockMatchingService(true),
    );

    await expect(useCase.execute({ jobId: 'job-1', traderUserId: 'trader-1' })).rejects.toThrow(ConflictError);
  });
});
