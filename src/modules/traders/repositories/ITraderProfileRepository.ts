import { TraderProfile } from '../domain/TraderProfile';

/**
 * Data needed to insert a new trader profile.
 * lat/lng are stored internally but derived from geocoding – not from the client.
 */
export interface CreateTraderProfileData {
  userId: string;
  tradeType: string;
  serviceMode: TraderProfile['serviceMode'];
  basePostcode: string | null;
  radiusKm: number | null;
  lat: number | null;
  lng: number | null;
  postcodes: string[];
  availableNow: boolean;
  eveningsOnly: boolean;
}

/**
 * Data for a partial update.
 * All fields are optional; only provided fields are applied.
 * lat/lng are re-derived from geocoding when basePostcode changes.
 */
export interface UpdateTraderProfileData {
  tradeType?: string;
  serviceMode?: TraderProfile['serviceMode'];
  basePostcode?: string | null;
  radiusKm?: number | null;
  lat?: number | null;
  lng?: number | null;
  postcodes?: string[];
  availableNow?: boolean;
  eveningsOnly?: boolean;
}

/**
 * Repository interface for the trader_profiles table.
 */
export interface ITraderProfileRepository {
  /**
   * Finds the profile for a given user ID.
   * Returns null if the trader has not set up a profile yet.
   */
  findByUserId(userId: string): Promise<TraderProfile | null>;

  /**
   * Inserts a new trader profile row and returns the created record.
   */
  create(data: CreateTraderProfileData): Promise<TraderProfile>;

  /**
   * Applies a partial update to an existing profile and returns the updated record.
   */
  update(userId: string, data: UpdateTraderProfileData): Promise<TraderProfile>;
}
