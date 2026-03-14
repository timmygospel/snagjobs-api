import { CreateJobUseCase } from '../CreateJobUseCase';
import { IJobRepository } from '../../../repositories/IJobRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { INotificationQueue } from '@infra/queue/INotificationQueue';
import { Job } from '../../../domain/Job';
import { ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for CreateJobUseCase.
 * Repository and GeocodingService are mocked.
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

function buildMockRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    findById: jest.fn(),
    findByCustomerId: jest.fn(),
    create: jest.fn().mockResolvedValue(mockJob),
    updateStatus: jest.fn(),
    ...overrides,
  };
}

function buildMockGeocodingService(): GeocodingService {
  return {
    getCoordinates: jest.fn().mockResolvedValue({ lat: 51.5, lng: -0.14 }),
  } as unknown as GeocodingService;
}

function buildMockQueue(): INotificationQueue {
  return { addJobCreated: jest.fn().mockResolvedValue(undefined) };
}

const validDTO = {
  customerId: 'user-1',
  tradeType: 'plumber',
  title: 'Fix leaking tap',
  description: 'Kitchen tap drips constantly',
  postcode: 'SW1A1AA',
  budgetCap: 40,
};

describe('CreateJobUseCase', () => {
  it('creates a job and geocodes the postcode', async () => {
    const repo = buildMockRepo();
    const geocodingService = buildMockGeocodingService();
    const queue = buildMockQueue();
    const useCase = new CreateJobUseCase(repo, geocodingService, queue);

    const result = await useCase.execute(validDTO);

    expect(result).toEqual(mockJob);
    expect(geocodingService.getCoordinates).toHaveBeenCalledWith('SW1A1AA');
    expect(queue.addJobCreated).toHaveBeenCalledWith({ jobId: 'job-1' });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 51.5, lng: -0.14, budgetCap: 40 }),
    );
  });

  it('throws ValidationError when budgetCap exceeds £50', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, budgetCap: 51 })).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when budgetCap is exactly £50 (valid boundary)', async () => {
    const repo = buildMockRepo();
    const useCase = new CreateJobUseCase(repo, buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, budgetCap: 50 })).resolves.toBeDefined();
  });

  it('throws ValidationError when budgetCap is zero or negative', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, budgetCap: 0 })).rejects.toThrow(ValidationError);
    await expect(useCase.execute({ ...validDTO, budgetCap: -5 })).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when title is empty', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, title: '' })).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when description is empty', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, description: '' })).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when postcode is empty', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, postcode: '' })).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when tradeType is empty', async () => {
    const useCase = new CreateJobUseCase(buildMockRepo(), buildMockGeocodingService(), buildMockQueue());

    await expect(useCase.execute({ ...validDTO, tradeType: '' })).rejects.toThrow(ValidationError);
  });
});
