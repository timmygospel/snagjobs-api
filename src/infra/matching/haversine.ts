const EARTH_RADIUS_KM = 6371;

/**
 * Calculates the great-circle distance between two points on Earth using the
 * Haversine formula.
 *
 * This is the metric used by the matching engine to decide whether a
 * radius-mode trader is close enough to a job's location.
 *
 * @param lat1 - Latitude of point 1 in decimal degrees
 * @param lng1 - Longitude of point 1 in decimal degrees
 * @param lat2 - Latitude of point 2 in decimal degrees
 * @param lng2 - Longitude of point 2 in decimal degrees
 * @returns Distance in kilometres
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

/**
 * Normalises a UK postcode to a consistent key format for comparison.
 * Strips whitespace and converts to uppercase.
 *
 * Used by both the geocoding cache and the postcode-mode matching logic.
 *
 * @param postcode - Raw postcode string (any case, any spacing)
 * @returns Normalised postcode string e.g. "SW1A1AA"
 */
export function normalisePostcode(postcode: string): string {
  return postcode.replace(/\s+/g, '').toUpperCase();
}

/**
 * Checks whether a job's postcode falls within a trader's list of covered postcodes.
 *
 * Matching is prefix-based: the trader can specify any level of granularity
 * (area "SW", district "SW1", sector "SW1A") and the job postcode must start
 * with one of those prefixes after normalisation.
 *
 * Examples:
 *   trader covers ["SW1"]     + job postcode "SW1A 1AA" → match (SW1A1AA starts with SW1)
 *   trader covers ["EC1A"]    + job postcode "SW1A 1AA" → no match
 *   trader covers ["SW1","E"] + job postcode "E1 1AB"   → match
 *
 * @param jobPostcode     - The postcode on the job record
 * @param traderPostcodes - The trader's list of covered postcode prefixes
 * @returns true if the job postcode is covered
 */
export function isPostcodeCovered(jobPostcode: string, traderPostcodes: string[]): boolean {
  const normJob = normalisePostcode(jobPostcode);
  return traderPostcodes.some((p) => normJob.startsWith(normalisePostcode(p)));
}
