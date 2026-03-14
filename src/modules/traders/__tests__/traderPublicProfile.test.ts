import express from 'express';
import supertest from 'supertest';
import { getTraderPublicProfile } from '../traderPublicController';

/**
 * Controller tests for GET /traders/:id.
 * traderModule singleton is mocked; no auth is required.
 */

jest.mock('../traderModule', () => ({
  createTraderProfileUseCase: { execute: jest.fn() },
  getTraderProfileUseCase: { execute: jest.fn() },
  updateTraderProfileUseCase: { execute: jest.fn() },
  getTraderPublicProfileUseCase: { execute: jest.fn() },
}));

import { getTraderPublicProfileUseCase } from '../traderModule';

const mockGetExec = getTraderPublicProfileUseCase.execute as jest.Mock;

const mockProfile = {
  id: 'profile-1',
  userId: 'trader-1',
  tradeType: 'plumber',
  serviceMode: 'radius',
  basePostcode: 'SW1A1AA',
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
  eveningsOnly: false,
  ratingAvg: 4.5,
  reviewCount: 8,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

function buildApp() {
  const app = express();
  app.use(express.json());
  app.get('/:id', getTraderPublicProfile);
  return supertest(app);
}

describe('GET /traders/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the public trader profile', async () => {
    mockGetExec.mockResolvedValue(mockProfile);

    const res = await buildApp().get('/trader-1');

    expect(res.status).toBe(200);
    expect(res.body.userId).toBe('trader-1');
    expect(res.body.tradeType).toBe('plumber');
    expect(res.body.ratingAvg).toBe(4.5);
    expect(res.body.reviewCount).toBe(8);
  });

  it('does not expose lat or lng in the response', async () => {
    mockGetExec.mockResolvedValue({ ...mockProfile, lat: 51.5, lng: -0.14 });

    const res = await buildApp().get('/trader-1');

    expect(res.body.lat).toBeUndefined();
    expect(res.body.lng).toBeUndefined();
  });

  it('returns 404 when the trader has no profile', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockGetExec.mockRejectedValue(new NotFoundError('Trader profile not found'));

    const res = await buildApp().get('/unknown');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Trader profile not found');
  });
});
