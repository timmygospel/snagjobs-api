import { GetMessagesUseCase } from '../GetMessagesUseCase';
import { IMessageRepository } from '../../../repositories/IMessageRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { IJobInterestRepository } from '@modules/jobs/repositories/IJobInterestRepository';
import { Job } from '@modules/jobs/domain/Job';
import { JobInterest } from '@modules/jobs/domain/JobInterest';
import { Message } from '../../../domain/Message';
import { ForbiddenError, NotFoundError } from '@common/errors/AppError';

/**
 * Unit tests for GetMessagesUseCase.
 */

const job: Job = {
  id: 'job-1', customerId: 'customer-1', tradeType: 'plumber', title: 'Fix tap',
  description: 'Drip', postcode: 'SW1A1AA', budgetCap: 40, status: 'open',
  acceptedTraderId: null, createdAt: new Date(),
};

const messages: Message[] = [
  { id: 'msg-1', jobId: 'job-1', senderId: 'customer-1', body: 'Hello', createdAt: new Date() },
  { id: 'msg-2', jobId: 'job-1', senderId: 'trader-1', body: 'On my way', createdAt: new Date() },
];

const interest: JobInterest = {
  id: 'int-1', jobId: 'job-1', traderId: 'trader-1', status: 'interested', createdAt: new Date(),
};

describe('GetMessagesUseCase', () => {
  it('returns messages for the job customer', async () => {
    const useCase = new GetMessagesUseCase(
      { findByJobId: jest.fn().mockResolvedValue(messages), create: jest.fn() },
      { findById: jest.fn().mockResolvedValue(job), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn() },
      { findByJobAndTrader: jest.fn(), findTraderJobViews: jest.fn(), create: jest.fn(), acceptJob: jest.fn() },
    );

    const result = await useCase.execute('job-1', 'customer-1');

    expect(result).toHaveLength(2);
  });

  it('returns messages for an interested trader', async () => {
    const useCase = new GetMessagesUseCase(
      { findByJobId: jest.fn().mockResolvedValue(messages), create: jest.fn() },
      { findById: jest.fn().mockResolvedValue(job), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn() },
      { findByJobAndTrader: jest.fn().mockResolvedValue(interest), findTraderJobViews: jest.fn(), create: jest.fn(), acceptJob: jest.fn() },
    );

    const result = await useCase.execute('job-1', 'trader-1');

    expect(result).toHaveLength(2);
  });

  it('throws ForbiddenError for a stranger with no interest', async () => {
    const useCase = new GetMessagesUseCase(
      { findByJobId: jest.fn(), create: jest.fn() },
      { findById: jest.fn().mockResolvedValue(job), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn() },
      { findByJobAndTrader: jest.fn().mockResolvedValue(null), findTraderJobViews: jest.fn(), create: jest.fn(), acceptJob: jest.fn() },
    );

    await expect(useCase.execute('job-1', 'stranger')).rejects.toThrow(ForbiddenError);
  });

  it('throws ForbiddenError for a rejected trader', async () => {
    const rejected: JobInterest = { ...interest, status: 'rejected' };
    const useCase = new GetMessagesUseCase(
      { findByJobId: jest.fn(), create: jest.fn() },
      { findById: jest.fn().mockResolvedValue(job), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn() },
      { findByJobAndTrader: jest.fn().mockResolvedValue(rejected), findTraderJobViews: jest.fn(), create: jest.fn(), acceptJob: jest.fn() },
    );

    await expect(useCase.execute('job-1', 'trader-1')).rejects.toThrow(ForbiddenError);
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const useCase = new GetMessagesUseCase(
      { findByJobId: jest.fn(), create: jest.fn() },
      { findById: jest.fn().mockResolvedValue(null), findByCustomerId: jest.fn(), create: jest.fn(), updateStatus: jest.fn() },
      { findByJobAndTrader: jest.fn(), findTraderJobViews: jest.fn(), create: jest.fn(), acceptJob: jest.fn() },
    );

    await expect(useCase.execute('missing', 'customer-1')).rejects.toThrow(NotFoundError);
  });
});
