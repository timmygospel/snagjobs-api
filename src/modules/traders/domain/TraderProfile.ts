/**
 * How the trader defines their service coverage area.
 * - radius   – a base postcode plus a distance in km; matching uses Haversine.
 * - postcode – an explicit list of postcodes the trader will cover.
 */
export type ServiceMode = 'radius' | 'postcode';

/**
 * TraderProfile domain entity.
 *
 * lat and lng are stored in the database for matching purposes but are
 * intentionally excluded from API responses to keep coordinates internal.
 */
export interface TraderProfile {
  id: string;
  userId: string;
  tradeType: string;
  serviceMode: ServiceMode;
  /** The trader's base postcode – used for radius-mode geocoding. */
  basePostcode: string | null;
  radiusKm: number | null;
  postcodes: string[];
  availableNow: boolean;
  eveningsOnly: boolean;
  ratingAvg: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}
