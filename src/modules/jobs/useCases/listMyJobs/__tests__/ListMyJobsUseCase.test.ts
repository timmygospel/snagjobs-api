import { ListMyJobsUseCase } from '../ListMyJobsUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { Job } from '../../../domain/Job';

/**
 * Unit tests for ListMyJobsUseCase.
 */

const makeJob = (id: string): Job => ({
  id,
  customerId: 'user-1',
  tradeType: 'plumber',
  title: 'Fix leaking tap',
  description: 'Kitchen tap drips constantly',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'open',
  acceptedTraderId: null,
  createdAt: new Date(),
});

describe('ListMyJobsUseCase', () => {
  it('returns all jobs for the customer', async () => {
    const jobs = [makeJob('job-1'), makeJob('job-2')];
    const repo: IJobRepository = {
      findById: jest.fn(),
      findByCustomerId: jest.fn().mockResolvedValue(jobs),
      create: jest.fn(),
      updateStatus: jest.fn(),
    };
    const useCase = new ListMyJobsUseCase(repo);

    const result = await useCase.execute('user-1');

    expect(result).toHaveLength(2);
    expect(repo.findByCustomerId).toHaveBeenCalledWith('user-1');
  });

  it('returns an empty array when the customer has no jobs', async () => {
    const repo: IJobRepository = {
      findById: jest.fn(),
      findByCustomerId: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      updateStatus: jest.fn(),
    };
    const useCase = new ListMyJobsUseCase(repo);

    const result = await useCase.execute('user-1');

    expect(result).toEqual([]);
  });
});
