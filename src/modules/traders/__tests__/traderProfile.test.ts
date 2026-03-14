import express from 'express';
import supertest from 'supertest';
import { createProfile, getProfile, updateProfile } from '../traderController';
import { User } from '@modules/users/domain/User';
import { TraderProfile } from '../domain/TraderProfile';

/**
 * Controller tests for POST/GET/PATCH /trader/profile.
 *
 * The traderModule singletons are mocked so no database or geocoding API
 * is needed. Auth is bypassed by injecting req.user directly.
 */

jest.mock('../traderModule', () => ({
  createTraderProfileUseCase: { execute: jest.fn() },
  getTraderProfileUseCase: { execute: jest.fn() },
  updateTraderProfileUseCase: { execute: jest.fn() },
}));

import {
  createTraderProfileUseCase,
  getTraderProfileUseCase,
  updateTraderProfileUseCase,
} from '../traderModule';

const mockCreate = createTraderProfileUseCase.execute as jest.Mock;
const mockGet = getTraderProfileUseCase.execute as jest.Mock;
const mockUpdate = updateTraderProfileUseCase.execute as jest.Mock;

const traderUser: User = {
  id: 'user-1',
  oauthSubject: 'oauth|trader1',
  role: 'trader',
  email: 'trader@example.com',
  name: 'Bob the Builder',
  createdAt: new Date(),
};

const mockProfile: TraderProfile = {
  id: 'profile-1',
  userId: 'user-1',
  tradeType: 'plumber',
  serviceMode: 'radius',
  basePostcode: 'SW1A1AA',
  radiusKm: 10,
  postcodes: [],
  availableNow: true,
  eveningsOnly: false,
  ratingAvg: 0,
  reviewCount: 0,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

/** Builds a minimal Express app with req.user injected and a single route. */
function buildApp(handler: typeof createProfile, user: User = traderUser) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = user;
    next();
  });
  app.post('/', handler);
  app.get('/', handler);
  app.patch('/', handler);
  return supertest(app);
}

describe('POST /trader/profile', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with the created profile', async () => {
    mockCreate.mockResolvedValue(mockProfile);

    const res = await buildApp(createProfile)
      .post('/')
      .send({
        tradeType: 'plumber',
        serviceMode: 'radius',
        basePostcode: 'SW1A1AA',
        radiusKm: 10,
        availableNow: true,
        eveningsOnly: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.tradeType).toBe('plumber');
    expect(res.body.serviceMode).toBe('radius');
  });

  it('returns 409 when the profile already exists', async () => {
    const { ConflictError } = await import('@common/errors/AppError');
    mockCreate.mockRejectedValue(new ConflictError('Trader profile already exists'));

    const res = await buildApp(createProfile).post('/').send({
      tradeType: 'plumber',
      serviceMode: 'radius',
      basePostcode: 'SW1A1AA',
      radiusKm: 10,
      availableNow: true,
      eveningsOnly: false,
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Trader profile already exists');
  });

  it('returns 400 when validation fails', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockCreate.mockRejectedValue(new ValidationError('basePostcode is required for radius mode'));

    const res = await buildApp(createProfile).post('/').send({
      tradeType: 'plumber',
      serviceMode: 'radius',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('basePostcode');
  });
});

describe('GET /trader/profile', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the profile', async () => {
    mockGet.mockResolvedValue(mockProfile);

    const res = await buildApp(getProfile).get('/');

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('profile-1');
    expect(res.body.tradeType).toBe('plumber');
  });

  it('returns 404 when no profile exists', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockGet.mockRejectedValue(new NotFoundError('Trader profile not found'));

    const res = await buildApp(getProfile).get('/');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Trader profile not found');
  });
});

describe('PATCH /trader/profile', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the updated profile', async () => {
    const updated = { ...mockProfile, availableNow: false };
    mockUpdate.mockResolvedValue(updated);

    const res = await buildApp(updateProfile).patch('/').send({ availableNow: false });

    expect(res.status).toBe(200);
    expect(res.body.availableNow).toBe(false);
  });

  it('returns 404 when no profile exists to update', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockUpdate.mockRejectedValue(new NotFoundError('Trader profile not found'));

    const res = await buildApp(updateProfile).patch('/').send({ availableNow: false });

    expect(res.status).toBe(404);
  });
});
