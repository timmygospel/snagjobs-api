import { UpdateTraderProfileUseCase } from '../UpdateTraderProfileUseCase';
import { ITraderProfileRepository } from '../../../repositories/ITraderProfileRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { TraderProfile } from '../../../domain/TraderProfile';
import { NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Unit tests for UpdateTraderProfileUseCase.
 */

const existingProfile: TraderProfile = {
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
    findByUserId: jest.fn().mockResolvedValue(existingProfile),
    create: jest.fn(),
    update: jest.fn().mockResolvedValue({ ...existingProfile, availableNow: false }),
    ...overrides,
  };
}

function buildMockGeocodingService(): GeocodingService {
  return {
    getCoordinates: jest.fn().mockResolvedValue({ lat: 51.5, lng: -0.14 }),
  } as unknown as GeocodingService;
}

describe('UpdateTraderProfileUseCase', () => {
  it('applies a partial update without re-geocoding when postcode is unchanged', async () => {
    const repo = buildMockRepo();
    const geocodingService = buildMockGeocodingService();
    const useCase = new UpdateTraderProfileUseCase(repo, geocodingService);

    await useCase.execute('user-1', { availableNow: false });

    expect(geocodingService.getCoordinates).not.toHaveBeenCalled();
    expect(repo.update).toHaveBeenCalledWith('user-1', expect.objectContaining({ availableNow: false }));
  });

  it('re-geocodes when the base postcode changes', async () => {
    const repo = buildMockRepo();
    const geocodingService = buildMockGeocodingService();
    const useCase = new UpdateTraderProfileUseCase(repo, geocodingService);

    await useCase.execute('user-1', { basePostcode: 'EC1A1BB' });

    expect(geocodingService.getCoordinates).toHaveBeenCalledWith('EC1A1BB');
    expect(repo.update).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ lat: 51.5, lng: -0.14 }),
    );
  });

  it('clears lat/lng when switching to postcode mode', async () => {
    const repo = buildMockRepo();
    const useCase = new UpdateTraderProfileUseCase(repo, buildMockGeocodingService());

    await useCase.execute('user-1', {
      serviceMode: 'postcode',
      postcodes: ['SW1', 'EC1'],
    });

    expect(repo.update).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ lat: null, lng: null }),
    );
  });

  it('throws NotFoundError when no profile exists', async () => {
    const repo = buildMockRepo({ findByUserId: jest.fn().mockResolvedValue(null) });
    const useCase = new UpdateTraderProfileUseCase(repo, buildMockGeocodingService());

    await expect(useCase.execute('user-1', { availableNow: false })).rejects.toThrow(NotFoundError);
  });

  it('throws ValidationError when the merged result violates mode rules', async () => {
    const repo = buildMockRepo();
    const useCase = new UpdateTraderProfileUseCase(repo, buildMockGeocodingService());

    // Switching to postcode mode without providing postcodes should fail
    await expect(
      useCase.execute('user-1', { serviceMode: 'postcode', postcodes: [] }),
    ).rejects.toThrow(ValidationError);
  });
});
