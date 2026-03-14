import { GetJobByIdUseCase } from '../GetJobByIdUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { Job } from '../../../domain/Job';
import { NotFoundError } from '@common/errors/AppError';

/**
 * Unit tests for GetJobByIdUseCase.
 */

const mockJob: Job = {
  id: 'job-1',
  customerId: 'user-1',
  tradeType: 'plumber',
  title: 'Fix leaking tap',
  description: 'Kitchen tap drips constantly',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'open',
  acceptedTraderId: null,
  createdAt: new Date(),
};

describe('GetJobByIdUseCase', () => {
  it('returns the job when found', async () => {
    const repo: IJobRepository = {
      findById: jest.fn().mockResolvedValue(mockJob),
      findByCustomerId: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
    };
    const useCase = new GetJobByIdUseCase(repo);

    const result = await useCase.execute('job-1');

    expect(result).toEqual(mockJob);
    expect(repo.findById).toHaveBeenCalledWith('job-1');
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const repo: IJobRepository = {
      findById: jest.fn().mockResolvedValue(null),
      findByCustomerId: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
    };
    const useCase = new GetJobByIdUseCase(repo);

    await expect(useCase.execute('missing-id')).rejects.toThrow(NotFoundError);
  });
});
