import { ListTraderJobsUseCase } from '../ListTraderJobsUseCase';
import { IJobInterestRepository, TraderJobView } from '../../../repositories/IJobInterestRepository';

/**
 * Unit tests for ListTraderJobsUseCase.
 */

const mockView: TraderJobView = {
  jobId: 'job-1',
  title: 'Fix tap',
  tradeType: 'plumber',
  description: 'Leaking kitchen tap',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  jobStatus: 'open',
  acceptedTraderId: null,
  customerId: 'customer-1',
  jobCreatedAt: new Date(),
  interestStatus: 'interested',
  interestCreatedAt: new Date(),
};

describe('ListTraderJobsUseCase', () => {
  it('returns the trader job views from the repository', async () => {
    const repo: IJobInterestRepository = {
      findByJobAndTrader: jest.fn(),
      findTraderJobViews: jest.fn().mockResolvedValue([mockView]),
      create: jest.fn(),
      acceptJob: jest.fn(),
    };
    const useCase = new ListTraderJobsUseCase(repo);

    const result = await useCase.execute('trader-1');

    expect(result).toHaveLength(1);
    expect(result[0].jobId).toBe('job-1');
    expect(result[0].interestStatus).toBe('interested');
    expect(repo.findTraderJobViews).toHaveBeenCalledWith('trader-1');
  });

  it('returns an empty array when the trader has no interest records', async () => {
    const repo: IJobInterestRepository = {
      findByJobAndTrader: jest.fn(),
      findTraderJobViews: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      acceptJob: jest.fn(),
    };
    const useCase = new ListTraderJobsUseCase(repo);

    const result = await useCase.execute('trader-1');

    expect(result).toEqual([]);
  });
});
