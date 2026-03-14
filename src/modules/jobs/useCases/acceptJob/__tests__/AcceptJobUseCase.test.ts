import { AcceptJobUseCase } from '../AcceptJobUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { IJobInterestRepository } from '../../../repositories/IJobInterestRepository';
import { Job } from '../../../domain/Job';
import { JobInterest } from '../../../domain/JobInterest';
import { ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for AcceptJobUseCase.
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

const acceptedJob: Job = { ...openJob, status: 'accepted', acceptedTraderId: 'trader-1' };

const interestRecord: JobInterest = {
  id: 'interest-1',
  jobId: 'job-1',
  traderId: 'trader-1',
  status: 'interested',
  createdAt: new Date(),
};

function buildMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    findById: jest.fn()
      .mockResolvedValueOnce(openJob)   // first call: pre-check
      .mockResolvedValueOnce(acceptedJob), // second call: fetch updated job
    findByCustomerId: jest.fn(),
    create: jest.fn(),
    updateStatus: jest.fn(),
    ...overrides,
  };
}

function buildMockInterestRepo(overrides: Partial<IJobInterestRepository> = {}): IJobInterestRepository {
  return {
    findByJobAndTrader: jest.fn().mockResolvedValue(interestRecord),
    findTraderJobViews: jest.fn(),
    create: jest.fn(),
    acceptJob: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('AcceptJobUseCase', () => {
  it('runs the accept transaction and returns the updated job', async () => {
    const interestRepo = buildMockInterestRepo();
    const useCase = new AcceptJobUseCase(buildMockJobRepo(), interestRepo);

    const result = await useCase.execute('job-1', 'trader-1');

    expect(interestRepo.acceptJob).toHaveBeenCalledWith('job-1', 'trader-1');
    expect(result.status).toBe('accepted');
    expect(result.acceptedTraderId).toBe('trader-1');
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const jobRepo = buildMockJobRepo({ findById: jest.fn().mockResolvedValue(null) });
    const useCase = new AcceptJobUseCase(jobRepo, buildMockInterestRepo());

    await expect(useCase.execute('missing', 'trader-1')).rejects.toThrow(NotFoundError);
  });

  it('throws ForbiddenError when the trader has not expressed interest', async () => {
    const interestRepo = buildMockInterestRepo({
      findByJobAndTrader: jest.fn().mockResolvedValue(null),
    });
    const useCase = new AcceptJobUseCase(buildMockJobRepo(), interestRepo);

    await expect(useCase.execute('job-1', 'trader-1')).rejects.toThrow(ForbiddenError);
  });

  it('propagates ValidationError from the transaction when job is no longer open', async () => {
    const interestRepo = buildMockInterestRepo({
      acceptJob: jest.fn().mockRejectedValue(new ValidationError('Job is no longer available for acceptance')),
    });
    const useCase = new AcceptJobUseCase(buildMockJobRepo(), interestRepo);

    await expect(useCase.execute('job-1', 'trader-1')).rejects.toThrow(ValidationError);
  });
});
