import { SendMessageUseCase } from '../SendMessageUseCase';
import { IMessageRepository } from '../../../repositories/IMessageRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { IJobInterestRepository } from '@modules/jobs/repositories/IJobInterestRepository';
import { Job } from '@modules/jobs/domain/Job';
import { JobInterest } from '@modules/jobs/domain/JobInterest';
import { Message } from '../../../domain/Message';
import { ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for SendMessageUseCase.
 */

const job: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Drip',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'open',
  acceptedTraderId: null,
  createdAt: new Date(),
};

const interest: JobInterest = {
  id: 'interest-1',
  jobId: 'job-1',
  traderId: 'trader-1',
  status: 'interested',
  createdAt: new Date(),
};

const message: Message = {
  id: 'msg-1',
  jobId: 'job-1',
  senderId: 'customer-1',
  body: 'Hello',
  createdAt: new Date(),
};

const mockMessageRepo = (): IMessageRepository => ({
  findByJobId: jest.fn(),
  create: jest.fn().mockResolvedValue(message),
});

const mockJobRepo = (jobOverride: Job | null = job): IJobRepository => ({
  findById: jest.fn().mockResolvedValue(jobOverride),
  findByCustomerId: jest.fn(),
  create: jest.fn(),
  updateStatus: jest.fn(),
});

const mockInterestRepo = (interestOverride: JobInterest | null = null): IJobInterestRepository => ({
  findByJobAndTrader: jest.fn().mockResolvedValue(interestOverride),
  findTraderJobViews: jest.fn(),
  create: jest.fn(),
  acceptJob: jest.fn(),
});

describe('SendMessageUseCase', () => {
  it('allows the job customer to send a message', async () => {
    const useCase = new SendMessageUseCase(mockMessageRepo(), mockJobRepo(), mockInterestRepo());

    const result = await useCase.execute({ jobId: 'job-1', senderId: 'customer-1', body: 'Hello' });

    expect(result.body).toBe('Hello');
  });

  it('allows an interested trader to send a message', async () => {
    const useCase = new SendMessageUseCase(
      mockMessageRepo(),
      mockJobRepo(),
      mockInterestRepo(interest),
    );

    const result = await useCase.execute({ jobId: 'job-1', senderId: 'trader-1', body: 'On my way' });

    expect(result).toBeDefined();
  });

  it('allows an accepted trader to send a message', async () => {
    const accepted: JobInterest = { ...interest, status: 'accepted' };
    const useCase = new SendMessageUseCase(
      mockMessageRepo(),
      mockJobRepo(),
      mockInterestRepo(accepted),
    );

    const result = await useCase.execute({ jobId: 'job-1', senderId: 'trader-1', body: 'Done!' });

    expect(result).toBeDefined();
  });

  it('throws ForbiddenError for a trader with no interest record', async () => {
    const useCase = new SendMessageUseCase(
      mockMessageRepo(),
      mockJobRepo(),
      mockInterestRepo(null),
    );

    await expect(
      useCase.execute({ jobId: 'job-1', senderId: 'trader-stranger', body: 'Hi' }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('throws ForbiddenError for a rejected trader', async () => {
    const rejected: JobInterest = { ...interest, status: 'rejected', traderId: 'trader-rejected' };
    const useCase = new SendMessageUseCase(
      mockMessageRepo(),
      mockJobRepo(),
      mockInterestRepo(rejected),
    );

    await expect(
      useCase.execute({ jobId: 'job-1', senderId: 'trader-rejected', body: 'Hi' }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('throws ValidationError when the body is empty', async () => {
    const useCase = new SendMessageUseCase(mockMessageRepo(), mockJobRepo(), mockInterestRepo());

    await expect(
      useCase.execute({ jobId: 'job-1', senderId: 'customer-1', body: '' }),
    ).rejects.toThrow(ValidationError);
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const useCase = new SendMessageUseCase(mockMessageRepo(), mockJobRepo(null), mockInterestRepo());

    await expect(
      useCase.execute({ jobId: 'missing', senderId: 'customer-1', body: 'Hello' }),
    ).rejects.toThrow(NotFoundError);
  });

  it('trims whitespace from the body before saving', async () => {
    const msgRepo = mockMessageRepo();
    const useCase = new SendMessageUseCase(msgRepo, mockJobRepo(), mockInterestRepo());

    await useCase.execute({ jobId: 'job-1', senderId: 'customer-1', body: '  Hello  ' });

    expect(msgRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Hello' }),
    );
  });
});
