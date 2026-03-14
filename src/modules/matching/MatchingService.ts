import { IMatchingRepository, TraderMatchData, JobMatchData } from './repositories/IMatchingRepository';
import { haversineDistanceKm, isPostcodeCovered } from '@infra/matching/haversine';
import { NotFoundError } from '@common/errors/AppError';

/**
 * MatchingService
 *
 * Core matching engine for the QuickJobs marketplace.
 *
 * Matching algorithm (as specified in the architecture brief):
 *   1. SQL pre-filter: fetch all trader profiles with the same trade_type.
 *      Optionally restrict to available_now = true.
 *   2. Application-layer filter: for each trader, apply the appropriate
 *      service-area check:
 *        - radius mode:   Haversine distance(trader, job) <= trader.radius_km
 *        - postcode mode: job postcode starts with one of the trader's prefixes
 *
 * Coordinates (lat/lng) are internal infrastructure fields and are never
 * exposed outside this service or the matching repository.
 */
export class MatchingService {
  constructor(private readonly matchingRepository: IMatchingRepository) {}

  /**
   * Finds all traders eligible to receive a given job.
   *
   * @param jobId           - The job to match against
   * @param filterAvailable - When true (default) only available traders are returned
   * @returns Array of trader user IDs that match the job
   * @throws NotFoundError if the job does not exist or has no coordinates
   */
  async findMatchingTraders(jobId: string, filterAvailable = true): Promise<string[]> {
    const job = await this.matchingRepository.getJobMatchData(jobId);

    if (!job) {
      throw new NotFoundError(`Job ${jobId} not found`);
    }

    const traders = await this.matchingRepository.findEligibleTraders(
      job.tradeType,
      !filterAvailable,
    );

    return traders
      .filter((trader) => this.traderCoversJob(trader, job))
      .map((trader) => trader.userId);
  }

  /**
   * Checks whether a specific trader is eligible to accept a specific job.
   *
   * Used by the job-acceptance use case (Phase 6) to gate the accept action.
   *
   * @param traderUserId - The trader's internal user ID
   * @param jobId        - The job they want to accept
   * @returns true if the trader is eligible, false otherwise
   * @throws NotFoundError if either the job or the trader profile does not exist
   */
  async isTraderEligible(traderUserId: string, jobId: string): Promise<boolean> {
    const [trader, job] = await Promise.all([
      this.matchingRepository.getTraderMatchData(traderUserId),
      this.matchingRepository.getJobMatchData(jobId),
    ]);

    if (!job) throw new NotFoundError(`Job ${jobId} not found`);
    if (!trader) return false; // trader has no profile → not eligible

    // Trade type must match
    if (trader.tradeType !== job.tradeType) return false;

    return this.traderCoversJob(trader, job);
  }

  /**
   * Applies the service-area check for a single trader against a single job.
   *
   * - radius mode:   computes Haversine distance and compares to radius_km
   * - postcode mode: checks prefix coverage
   *
   * Returns false if the required coordinates are missing (e.g. profile
   * was created before geocoding was set up).
   */
  private traderCoversJob(trader: TraderMatchData, job: JobMatchData): boolean {
    if (trader.serviceMode === 'radius') {
      if (trader.lat === null || trader.lng === null || trader.radiusKm === null) {
        return false;
      }

      const distance = haversineDistanceKm(trader.lat, trader.lng, job.lat, job.lng);
      return distance <= trader.radiusKm;
    }

    if (trader.serviceMode === 'postcode') {
      return isPostcodeCovered(job.postcode, trader.postcodes);
    }

    return false;
  }
}
