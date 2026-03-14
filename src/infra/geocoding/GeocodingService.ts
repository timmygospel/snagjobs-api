import { Coordinates, IPostcodeGeocoder } from './IPostcodeGeocoder';
import { IPostcodeCacheRepository } from './IPostcodeCacheRepository';
import { ValidationError } from '@common/errors/AppError';

/**
 * GeocodingService
 *
 * Provides cache-first postcode geocoding.
 *
 * Flow:
 *   1. Check postcode_cache for existing lat/lng.
 *   2. On cache miss: call the external geocoder (postcodes.io).
 *   3. Store the result in the cache.
 *   4. Return the coordinates.
 *
 * Throws a ValidationError if the postcode is not recognised so the caller
 * can surface a 400 response rather than a 500.
 */
export class GeocodingService {
  constructor(
    private readonly geocoder: IPostcodeGeocoder,
    private readonly cache: IPostcodeCacheRepository,
  ) {}

  /**
   * Resolves a UK postcode to coordinates.
   * Results are cached in the database to avoid repeated API calls.
   * Throws ValidationError if the postcode is not found.
   */
  async getCoordinates(postcode: string): Promise<Coordinates> {
    // 1. Check the cache first
    const cached = await this.cache.find(postcode);
    if (cached) {
      return { lat: cached.lat, lng: cached.lng };
    }

    // 2. Call the external geocoding API
    const result = await this.geocoder.geocode(postcode);
    if (!result) {
      throw new ValidationError(`Postcode not found: ${postcode}`);
    }

    // 3. Store in cache for future requests
    await this.cache.save({ postcode, lat: result.lat, lng: result.lng });

    return result;
  }
}
