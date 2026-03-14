import { GetTraderPublicProfileUseCase } from '../GetTraderPublicProfileUseCase';
import { ITraderProfileRepository } from '../../../repositories/ITraderProfileRepository';
import { TraderProfile } from '../../../domain/TraderProfile';
import { NotFoundError } from '@common/errors/AppError';

/**
 * Unit tests for GetTraderPublicProfileUseCase.
 */

const mockProfile: TraderProfile = {
  id: 'profile-1',
  userId: 'trader-1',
  tradeType: 'plumber',
  serviceMode: 'radius',
  basePostcode: 'SW1A1AA',
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
  eveningsOnly: false,
  ratingAvg: 4.5,
  reviewCount: 8,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('GetTraderPublicProfileUseCase', () => {
  it('returns the profile when it exists', async () => {
    const repo: ITraderProfileRepository = {
      findByUserId: jest.fn().mockResolvedValue(mockProfile),
      create: jest.fn(),
      update: jest.fn(),
    };
    const useCase = new GetTraderPublicProfileUseCase(repo);

    const result = await useCase.execute('trader-1');

    expect(result).toEqual(mockProfile);
    expect(repo.findByUserId).toHaveBeenCalledWith('trader-1');
  });

  it('throws NotFoundError when no profile exists', async () => {
    const repo: ITraderProfileRepository = {
      findByUserId: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
    };
    const useCase = new GetTraderPublicProfileUseCase(repo);

    await expect(useCase.execute('unknown')).rejects.toThrow(NotFoundError);
  });
});
