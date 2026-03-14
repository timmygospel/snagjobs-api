import { CompleteJobUseCase } from '../CompleteJobUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { Job } from '../../../domain/Job';
import { ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for CompleteJobUseCase.
 */

const acceptedJob: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Drip',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'accepted',
  acceptedTraderId: 'trader-1',
  createdAt: new Date(),
};

const completedJob: Job = { ...acceptedJob, status: 'completed' };

function buildMockRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    findById: jest.fn().mockResolvedValue(acceptedJob),
    findByCustomerId: jest.fn(),
    create: jest.fn(),
    updateStatus: jest.fn().mockResolvedValue(completedJob),
    ...overrides,
  };
}

describe('CompleteJobUseCase', () => {
  it('transitions the job to completed and returns the updated job', async () => {
    const repo = buildMockRepo();
    const useCase = new CompleteJobUseCase(repo);

    const result = await useCase.execute('job-1', 'customer-1');

    expect(repo.updateStatus).toHaveBeenCalledWith('job-1', 'completed');
    expect(result.status).toBe('completed');
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const useCase = new CompleteJobUseCase(
      buildMockRepo({ findById: jest.fn().mockResolvedValue(null) }),
    );

    await expect(useCase.execute('missing', 'customer-1')).rejects.toThrow(NotFoundError);
  });

  it('throws ForbiddenError when the caller is not the job customer', async () => {
    const useCase = new CompleteJobUseCase(buildMockRepo());

    await expect(useCase.execute('job-1', 'stranger')).rejects.toThrow(ForbiddenError);
  });

  it('throws ValidationError when the job is not in accepted status', async () => {
    const openJob: Job = { ...acceptedJob, status: 'open', acceptedTraderId: null };
    const useCase = new CompleteJobUseCase(
      buildMockRepo({ findById: jest.fn().mockResolvedValue(openJob) }),
    );

    await expect(useCase.execute('job-1', 'customer-1')).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when the job is already completed', async () => {
    const useCase = new CompleteJobUseCase(
      buildMockRepo({ findById: jest.fn().mockResolvedValue(completedJob) }),
    );

    await expect(useCase.execute('job-1', 'customer-1')).rejects.toThrow(ValidationError);
  });
});
