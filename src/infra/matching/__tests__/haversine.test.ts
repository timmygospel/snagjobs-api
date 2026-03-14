import { haversineDistanceKm, isPostcodeCovered, normalisePostcode } from '../haversine';

/**
 * Tests for the Haversine distance utility and postcode matching helpers.
 * These are pure functions so no mocking is needed.
 */

describe('haversineDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceKm(51.5074, -0.1278, 51.5074, -0.1278)).toBe(0);
  });

  it('calculates the distance between London and Manchester (~262 km)', () => {
    // London: 51.5074, -0.1278  Manchester: 53.4808, -2.2426
    const distance = haversineDistanceKm(51.5074, -0.1278, 53.4808, -2.2426);
    expect(distance).toBeGreaterThan(250);
    expect(distance).toBeLessThan(275);
  });

  it('calculates the distance between London and Birmingham (~162 km)', () => {
    // London: 51.5074, -0.1278  Birmingham: 52.4862, -1.8904
    const distance = haversineDistanceKm(51.5074, -0.1278, 52.4862, -1.8904);
    expect(distance).toBeGreaterThan(155);
    expect(distance).toBeLessThan(170);
  });

  it('is symmetric (A→B == B→A)', () => {
    const ab = haversineDistanceKm(51.5, -0.1, 53.5, -2.2);
    const ba = haversineDistanceKm(53.5, -2.2, 51.5, -0.1);
    expect(Math.abs(ab - ba)).toBeLessThan(0.001);
  });
});

describe('normalisePostcode', () => {
  it('removes spaces and uppercases', () => {
    expect(normalisePostcode('sw1a 1aa')).toBe('SW1A1AA');
    expect(normalisePostcode('EC1A 1BB')).toBe('EC1A1BB');
    expect(normalisePostcode('sw1')).toBe('SW1');
  });
});

describe('isPostcodeCovered', () => {
  it('returns true when the job postcode starts with a trader prefix', () => {
    expect(isPostcodeCovered('SW1A 1AA', ['SW1'])).toBe(true);
    expect(isPostcodeCovered('EC1A 1BB', ['EC1A'])).toBe(true);
    expect(isPostcodeCovered('E1 1AB', ['E'])).toBe(true);
  });

  it('returns false when no prefix matches', () => {
    expect(isPostcodeCovered('SW1A 1AA', ['EC1', 'N1'])).toBe(false);
  });

  it('returns true when one of several trader postcodes matches', () => {
    expect(isPostcodeCovered('SW1A 1AA', ['EC1', 'SW1', 'N1'])).toBe(true);
  });

  it('handles normalisation differences between job and trader postcodes', () => {
    expect(isPostcodeCovered('sw1a 1aa', ['SW1'])).toBe(true);
    expect(isPostcodeCovered('SW1A1AA', ['sw1'])).toBe(true);
  });

  it('returns false for an empty trader postcodes array', () => {
    expect(isPostcodeCovered('SW1A 1AA', [])).toBe(false);
  });
});
