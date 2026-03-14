import { TraderProfile } from '../../domain/TraderProfile';
import { ITraderProfileRepository } from '../../repositories/ITraderProfileRepository';
import { NotFoundError } from '@common/errors/AppError';

/**
 * Retrieves a trader's public profile by their user ID.
 *
 * This use case is accessible without authentication so any visitor can
 * view a trader's rating and service area before deciding to engage.
 */
export class GetTraderPublicProfileUseCase {
  constructor(private readonly traderProfileRepository: ITraderProfileRepository) {}

  /**
   * Returns the trader profile for the given user ID.
   * Throws NotFoundError if the trader has not set up a profile.
   *
   * @param userId - The trader's user ID.
   */
  async execute(userId: string): Promise<TraderProfile> {
    const profile = await this.traderProfileRepository.findByUserId(userId);

    if (!profile) {
      throw new NotFoundError('Trader profile not found');
    }

    return profile;
  }
}
