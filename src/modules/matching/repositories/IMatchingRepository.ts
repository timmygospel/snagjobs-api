/**
 * Internal trader data used exclusively by the matching engine.
 * Includes lat/lng and radius_km which are stored in the database but are
 * intentionally absent from the public TraderProfile domain type.
 */
export interface TraderMatchData {
  userId: string;
  tradeType: string;
  serviceMode: 'radius' | 'postcode';
  /** Geocoded latitude – null if not yet set or not in radius mode. */
  lat: number | null;
  /** Geocoded longitude – null if not yet set or not in radius mode. */
  lng: number | null;
  radiusKm: number | null;
  postcodes: string[];
  availableNow: boolean;
}

/**
 * Internal job data used exclusively by the matching engine.
 * Includes the geocoded lat/lng stored on the job at creation time.
 */
export interface JobMatchData {
  id: string;
  tradeType: string;
  postcode: string;
  /** Geocoded latitude stored at job creation time. */
  lat: number;
  /** Geocoded longitude stored at job creation time. */
  lng: number;
}

/**
 * Repository interface for the matching engine's data-access needs.
 * Queries columns (lat, lng) that are internal-only and not part of the
 * public domain types.
 */
export interface IMatchingRepository {
  /**
   * Returns matching data for all traders with the given trade_type.
   * When includeUnavailable is false (default), only traders with
   * available_now = true are returned.
   */
  findEligibleTraders(tradeType: string, includeUnavailable?: boolean): Promise<TraderMatchData[]>;

  /**
   * Returns the matching data for a single job including its stored coordinates.
   * Returns null if the job does not exist.
   */
  getJobMatchData(jobId: string): Promise<JobMatchData | null>;

  /**
   * Returns the matching data for a single trader profile.
   * Returns null if the trader has no profile.
   */
  getTraderMatchData(userId: string): Promise<TraderMatchData | null>;
}
