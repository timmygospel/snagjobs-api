import { NotificationWorker } from '../NotificationWorker';
import { MatchingService } from '@modules/matching/MatchingService';
import { JOB_CREATED_EVENT } from '../JobNotificationQueue';

/**
 * Unit tests for NotificationWorker.
 *
 * BullMQ's Worker is mocked at the module level so no Redis connection
 * is required. The test validates that the worker calls matchingService
 * when it receives a job.created event.
 */

let capturedProcessor: ((job: { name: string; data: unknown }) => Promise<void>) | null = null;

jest.mock('bullmq', () => ({
  Worker: jest.fn().mockImplementation((_name: string, processor: (job: unknown) => Promise<void>) => {
    capturedProcessor = processor;
    return {
      on: jest.fn(),
      close: jest.fn().mockResolvedValue(undefined),
    };
  }),
}));

function buildMockMatchingService(traderIds: string[] = ['trader-1']): MatchingService {
  return {
    findMatchingTraders: jest.fn().mockResolvedValue(traderIds),
    isTraderEligible: jest.fn(),
  } as unknown as MatchingService;
}

describe('NotificationWorker', () => {
  beforeEach(() => {
    capturedProcessor = null;
    jest.clearAllMocks();
  });

  it('calls findMatchingTraders when a job.created event arrives', async () => {
    const matchingService = buildMockMatchingService(['trader-1', 'trader-2']);
    new NotificationWorker(matchingService, { host: 'localhost', port: 6379 });

    await capturedProcessor!({ name: JOB_CREATED_EVENT, data: { jobId: 'job-1' } });

    expect(matchingService.findMatchingTraders).toHaveBeenCalledWith('job-1');
  });

  it('does not call findMatchingTraders for unknown event names', async () => {
    const matchingService = buildMockMatchingService();
    new NotificationWorker(matchingService, { host: 'localhost', port: 6379 });

    await capturedProcessor!({ name: 'unknown.event', data: {} });

    expect(matchingService.findMatchingTraders).not.toHaveBeenCalled();
  });

  it('close() shuts down the underlying BullMQ worker', async () => {
    const matchingService = buildMockMatchingService();
    const worker = new NotificationWorker(matchingService, { host: 'localhost', port: 6379 });

    await expect(worker.close()).resolves.toBeUndefined();
  });
});
