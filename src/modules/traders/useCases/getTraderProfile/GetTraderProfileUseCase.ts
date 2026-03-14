import { TraderProfile } from '../../domain/TraderProfile';
import { ITraderProfileRepository } from '../../repositories/ITraderProfileRepository';
import { NotFoundError } from '@common/errors/AppError';

/**
 * GetTraderProfileUseCase
 *
 * Retrieves the trader profile for the authenticated user.
 * Throws NotFoundError if the trader has not created a profile yet.
 */
export class GetTraderProfileUseCase {
  constructor(private readonly traderProfileRepository: ITraderProfileRepository) {}

  /**
   * Executes the use case.
   * Returns the trader's profile or throws NotFoundError.
   */
  async execute(userId: string): Promise<TraderProfile> {
    const profile = await this.traderProfileRepository.findByUserId(userId);

    if (!profile) {
      throw new NotFoundError('Trader profile not found');
    }

    return profile;
  }
}
