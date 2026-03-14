import { CreateTraderProfileUseCase } from '../CreateTraderProfileUseCase';
import { ITraderProfileRepository } from '../../../repositories/ITraderProfileRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { TraderProfile } from '../../../domain/TraderProfile';
import { ConflictError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for CreateTraderProfileUseCase.
 * Both the repository and GeocodingService are mocked.
 */

const mockProfile: TraderProfile = {
  id: 'profile-1',
  userId: 'user-1',
  tradeType: 'plumber',
  serviceMode: 'radius',
  basePostcode: 'SW1A1AA',
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
  eveningsOnly: false,
  ratingAvg: 0,
  reviewCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function buildMockRepo(overrides: Partial<ITraderProfileRepository> = {}): ITraderProfileRepository {
  return {
    findByUserId: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue(mockProfile),
    update: jest.fn(),
    ...overrides,
  };
}

function buildMockGeocodingService(
  overrides: Partial<GeocodingService> = {},
): GeocodingService {
  return {
    getCoordinates: jest.fn().mockResolvedValue({ lat: 51.5, lng: -0.14 }),
    ...overrides,
  } as unknown as GeocodingService;
}

describe('CreateTraderProfileUseCase', () => {
  it('creates a radius-mode profile and geocodes the base postcode', async () => {
    const repo = buildMockRepo();
    const geocodingService = buildMockGeocodingService();
    const useCase = new CreateTraderProfileUseCase(repo, geocodingService);

    const result = await useCase.execute({
      userId: 'user-1',
      tradeType: 'plumber',
      serviceMode: 'radius',
      basePostcode: 'SW1A1AA',
      radiusKm: 10,
      availableNow: true,
      eveningsOnly: false,
    });

    expect(result).toEqual(mockProfile);
    expect(geocodingService.getCoordinates).toHaveBeenCalledWith('SW1A1AA');
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 51.5, lng: -0.14 }),
    );
  });

  it('creates a postcode-mode profile without geocoding', async () => {
    const postcodeProfile = { ...mockProfile, serviceMode: 'postcode' as const, postcodes: ['SW1', 'EC1'] };
    const repo = buildMockRepo({ create: jest.fn().mockResolvedValue(postcodeProfile) });
    const geocodingService = buildMockGeocodingService();
    const useCase = new CreateTraderProfileUseCase(repo, geocodingService);

    await useCase.execute({
      userId: 'user-1',
      tradeType: 'electrician',
      serviceMode: 'postcode',
      postcodes: ['SW1', 'EC1'],
      availableNow: true,
      eveningsOnly: false,
    });

    expect(geocodingService.getCoordinates).not.toHaveBeenCalled();
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ postcodes: ['SW1', 'EC1'], lat: null, lng: null }),
    );
  });

  it('throws ConflictError if the trader already has a profile', async () => {
    const repo = buildMockRepo({ findByUserId: jest.fn().mockResolvedValue(mockProfile) });
    const useCase = new CreateTraderProfileUseCase(repo, buildMockGeocodingService());

    await expect(
      useCase.execute({
        userId: 'user-1',
        tradeType: 'plumber',
        serviceMode: 'radius',
        basePostcode: 'SW1A1AA',
        radiusKm: 10,
        availableNow: true,
        eveningsOnly: false,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('throws ValidationError when tradeType is missing', async () => {
    const useCase = new CreateTraderProfileUseCase(buildMockRepo(), buildMockGeocodingService());

    await expect(
      useCase.execute({
        userId: 'user-1',
        tradeType: '',
        serviceMode: 'radius',
        basePostcode: 'SW1A1AA',
        radiusKm: 10,
        availableNow: true,
        eveningsOnly: false,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when radius mode is missing basePostcode', async () => {
    const useCase = new CreateTraderProfileUseCase(buildMockRepo(), buildMockGeocodingService());

    await expect(
      useCase.execute({
        userId: 'user-1',
        tradeType: 'plumber',
        serviceMode: 'radius',
        radiusKm: 10,
        availableNow: true,
        eveningsOnly: false,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when radius mode has radiusKm of zero', async () => {
    const useCase = new CreateTraderProfileUseCase(buildMockRepo(), buildMockGeocodingService());

    await expect(
      useCase.execute({
        userId: 'user-1',
        tradeType: 'plumber',
        serviceMode: 'radius',
        basePostcode: 'SW1A1AA',
        radiusKm: 0,
        availableNow: true,
        eveningsOnly: false,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('throws ValidationError when postcode mode has empty postcodes array', async () => {
    const useCase = new CreateTraderProfileUseCase(buildMockRepo(), buildMockGeocodingService());

    await expect(
      useCase.execute({
        userId: 'user-1',
        tradeType: 'plumber',
        serviceMode: 'postcode',
        postcodes: [],
        availableNow: true,
        eveningsOnly: false,
      }),
    ).rejects.toThrow(ValidationError);
  });
});
