import { Coordinates, IPostcodeGeocoder } from './IPostcodeGeocoder';

/**
 * Geocodes UK postcodes using the free postcodes.io API.
 * No API key required. Rate limits apply for heavy use.
 *
 * Normalises the postcode (strips spaces, uppercases) before the request
 * so the URL is always clean.
 */
export class PostcodesIoGeocoder implements IPostcodeGeocoder {
  private readonly baseUrl = 'https://api.postcodes.io/postcodes';

  /**
   * Looks up the lat/lng for a UK postcode via postcodes.io.
   * Returns null if the postcode is not recognised (terminated or invalid).
   * Throws if the network request fails or the API returns an unexpected status.
   */
  async geocode(postcode: string): Promise<Coordinates | null> {
    const normalised = postcode.replace(/\s+/g, '').toUpperCase();
    const url = `${this.baseUrl}/${encodeURIComponent(normalised)}`;

    const response = await fetch(url);

    // 404 means the postcode is not in the database (invalid or terminated)
    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`postcodes.io returned ${response.status} for postcode ${postcode}`);
    }

    const body = (await response.json()) as {
      status: number;
      result: { latitude: number; longitude: number } | null;
    };

    if (!body.result) return null;

    return {
      lat: body.result.latitude,
      lng: body.result.longitude,
    };
  }
}
