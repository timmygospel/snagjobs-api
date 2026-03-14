import { GetTraderProfileUseCase } from '../GetTraderProfileUseCase';
import { ITraderProfileRepository } from '../../../repositories/ITraderProfileRepository';
import { TraderProfile } from '../../../domain/TraderProfile';
import { NotFoundError } from '@common/errors/AppError';

/**
 * Unit tests for GetTraderProfileUseCase.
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

describe('GetTraderProfileUseCase', () => {
  it('returns the profile when it exists', async () => {
    const repo: ITraderProfileRepository = {
      findByUserId: jest.fn().mockResolvedValue(mockProfile),
      create: jest.fn(),
      update: jest.fn(),
    };
    const useCase = new GetTraderProfileUseCase(repo);

    const result = await useCase.execute('user-1');

    expect(result).toEqual(mockProfile);
    expect(repo.findByUserId).toHaveBeenCalledWith('user-1');
  });

  it('throws NotFoundError when no profile exists', async () => {
    const repo: ITraderProfileRepository = {
      findByUserId: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
    };
    const useCase = new GetTraderProfileUseCase(repo);

    await expect(useCase.execute('user-1')).rejects.toThrow(NotFoundError);
  });
});
