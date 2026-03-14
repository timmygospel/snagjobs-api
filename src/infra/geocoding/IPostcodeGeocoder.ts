/**
 * Coordinates returned by a successful geocoding lookup.
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Interface for a postcode geocoder.
 * The implementation calls an external API (postcodes.io for UK postcodes).
 * Decoupled via this interface so tests can inject a mock without HTTP calls.
 */
export interface IPostcodeGeocoder {
  /**
   * Resolves a UK postcode to latitude/longitude.
   * Returns null if the postcode is not found (invalid or terminated postcode).
   * Throws on network or API errors.
   */
  geocode(postcode: string): Promise<Coordinates | null>;
}
