import { MatchingService } from '../MatchingService';
import { IMatchingRepository, JobMatchData, TraderMatchData } from '../repositories/IMatchingRepository';
import { NotFoundError } from '@common/errors/AppError';

/**
 * Unit tests for MatchingService.
 *
 * All database access is mocked via IMatchingRepository.
 * Real coordinates are used so the Haversine function is exercised too.
 *
 * Reference locations (approximate):
 *   Central London: 51.5074, -0.1278
 *   5 km from London: 51.5522, -0.1278  (~5 km north)
 *   20 km from London: 51.6874, -0.1278  (~20 km north)
 */

// Central London job
const londonJob: JobMatchData = {
  id: 'job-1',
  tradeType: 'plumber',
  postcode: 'SW1A1AA',
  lat: 51.5074,
  lng: -0.1278,
};

// Trader sitting ~5 km from the job
const nearbyTrader: TraderMatchData = {
  userId: 'trader-near',
  tradeType: 'plumber',
  serviceMode: 'radius',
  lat: 51.5522,
  lng: -0.1278,
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
};

// Trader sitting ~20 km from the job (outside a 10 km radius)
const farTrader: TraderMatchData = {
  userId: 'trader-far',
  tradeType: 'plumber',
  serviceMode: 'radius',
  lat: 51.6874,
  lng: -0.1278,
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
};

// Postcode-mode trader covering SW1
const postcodeTrader: TraderMatchData = {
  userId: 'trader-postcode',
  tradeType: 'plumber',
  serviceMode: 'postcode',
  lat: null,
  lng: null,
  radiusKm: null,
  postcodes: ['SW1'],
  availableNow: true,
};

// Electrician – wrong trade type
const wrongTradeTrader: TraderMatchData = {
  ...nearbyTrader,
  userId: 'trader-wrong-trade',
  tradeType: 'electrician',
};

// Unavailable trader
const unavailableTrader: TraderMatchData = {
  ...nearbyTrader,
  userId: 'trader-unavailable',
  availableNow: false,
};

function buildMockRepo(overrides: Partial<IMatchingRepository> = {}): IMatchingRepository {
  return {
    findEligibleTraders: jest.fn().mockResolvedValue([]),
    getJobMatchData: jest.fn().mockResolvedValue(londonJob),
    getTraderMatchData: jest.fn().mockResolvedValue(nearbyTrader),
    ...overrides,
  };
}

// ─── findMatchingTraders ────────────────────────────────────────────────────

describe('MatchingService.findMatchingTraders', () => {
  it('returns trader IDs whose radius covers the job location', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([nearbyTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).toContain('trader-near');
  });

  it('excludes radius-mode traders outside their radius', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([farTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).not.toContain('trader-far');
  });

  it('includes postcode-mode traders whose prefixes cover the job postcode', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([postcodeTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).toContain('trader-postcode');
  });

  it('excludes postcode-mode traders whose prefixes do not cover the job', async () => {
    const northLondonTrader: TraderMatchData = {
      ...postcodeTrader,
      userId: 'trader-north',
      postcodes: ['N1', 'N2'],
    };
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([northLondonTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).not.toContain('trader-north');
  });

  it('filters by trade_type (only plumbers for a plumbing job)', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([wrongTradeTrader]),
    });
    const service = new MatchingService(repo);

    // The repo already filters by trade_type at the SQL level, so wrong-trade
    // traders should not appear in the result from findEligibleTraders.
    // This test verifies the repo is called with the correct trade_type.
    await service.findMatchingTraders('job-1');

    expect(repo.findEligibleTraders).toHaveBeenCalledWith('plumber', false);
  });

  it('excludes unavailable traders when filterAvailable is true (default)', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([unavailableTrader]),
    });
    const service = new MatchingService(repo);

    // filterAvailable=true → repo called with includeUnavailable=false
    await service.findMatchingTraders('job-1');
    expect(repo.findEligibleTraders).toHaveBeenCalledWith('plumber', false);
  });

  it('includes unavailable traders when filterAvailable is false', async () => {
    const repo = buildMockRepo({
      // Simulate the repo returning unavailable traders when asked
      findEligibleTraders: jest.fn().mockResolvedValue([unavailableTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1', false);

    expect(result).toContain('trader-unavailable');
    expect(repo.findEligibleTraders).toHaveBeenCalledWith('plumber', true);
  });

  it('returns multiple matched traders', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([nearbyTrader, postcodeTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).toHaveLength(2);
    expect(result).toContain('trader-near');
    expect(result).toContain('trader-postcode');
  });

  it('returns an empty array when no traders match', async () => {
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([farTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).toHaveLength(0);
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const repo = buildMockRepo({ getJobMatchData: jest.fn().mockResolvedValue(null) });
    const service = new MatchingService(repo);

    await expect(service.findMatchingTraders('missing-job')).rejects.toThrow(NotFoundError);
  });

  it('returns false for radius-mode trader with missing coordinates', async () => {
    const incompleteTrader: TraderMatchData = {
      ...nearbyTrader,
      userId: 'trader-incomplete',
      lat: null,
      lng: null,
    };
    const repo = buildMockRepo({
      findEligibleTraders: jest.fn().mockResolvedValue([incompleteTrader]),
    });
    const service = new MatchingService(repo);

    const result = await service.findMatchingTraders('job-1');

    expect(result).not.toContain('trader-incomplete');
  });
});

// ─── isTraderEligible ───────────────────────────────────────────────────────

describe('MatchingService.isTraderEligible', () => {
  it('returns true when the trader is within radius and trade type matches', async () => {
    const repo = buildMockRepo({
      getTraderMatchData: jest.fn().mockResolvedValue(nearbyTrader),
      getJobMatchData: jest.fn().mockResolvedValue(londonJob),
    });
    const service = new MatchingService(repo);

    const result = await service.isTraderEligible('trader-near', 'job-1');

    expect(result).toBe(true);
  });

  it('returns false when the trader is outside their radius', async () => {
    const repo = buildMockRepo({
      getTraderMatchData: jest.fn().mockResolvedValue(farTrader),
      getJobMatchData: jest.fn().mockResolvedValue(londonJob),
    });
    const service = new MatchingService(repo);

    const result = await service.isTraderEligible('trader-far', 'job-1');

    expect(result).toBe(false);
  });

  it('returns false when trade types do not match', async () => {
    const repo = buildMockRepo({
      getTraderMatchData: jest.fn().mockResolvedValue({
        ...nearbyTrader,
        tradeType: 'electrician',
      }),
      getJobMatchData: jest.fn().mockResolvedValue(londonJob),
    });
    const service = new MatchingService(repo);

    const result = await service.isTraderEligible('trader-near', 'job-1');

    expect(result).toBe(false);
  });

  it('returns true for a postcode-mode trader whose prefix matches', async () => {
    const repo = buildMockRepo({
      getTraderMatchData: jest.fn().mockResolvedValue(postcodeTrader),
      getJobMatchData: jest.fn().mockResolvedValue(londonJob),
    });
    const service = new MatchingService(repo);

    const result = await service.isTraderEligible('trader-postcode', 'job-1');

    expect(result).toBe(true);
  });

  it('returns false when the trader has no profile', async () => {
    const repo = buildMockRepo({
      getTraderMatchData: jest.fn().mockResolvedValue(null),
    });
    const service = new MatchingService(repo);

    const result = await service.isTraderEligible('trader-no-profile', 'job-1');

    expect(result).toBe(false);
  });

  it('throws NotFoundError when the job does not exist', async () => {
    const repo = buildMockRepo({ getJobMatchData: jest.fn().mockResolvedValue(null) });
    const service = new MatchingService(repo);

    await expect(service.isTraderEligible('trader-near', 'missing-job')).rejects.toThrow(
      NotFoundError,
    );
  });
});
