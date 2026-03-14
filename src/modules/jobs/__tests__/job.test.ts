import express from 'express';
import supertest from 'supertest';
import { createJob, getJobById, listMyJobs } from '../jobController';
import { User } from '@modules/users/domain/User';
import { Job } from '../domain/Job';

/**
 * Controller tests for POST /jobs, GET /jobs/:id, GET /jobs?mine=true.
 *
 * jobModule singletons are mocked so no database or geocoding is needed.
 * Auth is bypassed by injecting req.user directly.
 */

jest.mock('../jobModule', () => ({
  createJobUseCase: { execute: jest.fn() },
  getJobByIdUseCase: { execute: jest.fn() },
  listMyJobsUseCase: { execute: jest.fn() },
}));

import { createJobUseCase, getJobByIdUseCase, listMyJobsUseCase } from '../jobModule';

const mockCreateExec = createJobUseCase.execute as jest.Mock;
const mockGetExec = getJobByIdUseCase.execute as jest.Mock;
const mockListExec = listMyJobsUseCase.execute as jest.Mock;

const customerUser: User = {
  id: 'user-1',
  oauthSubject: 'oauth|cust1',
  role: 'customer',
  email: 'alice@example.com',
  name: 'Alice',
  createdAt: new Date(),
};

const mockJob: Job = {
  id: 'job-1',
  customerId: 'user-1',
  tradeType: 'plumber',
  title: 'Fix leaking tap',
  description: 'Kitchen tap drips constantly',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'open',
  acceptedTraderId: null,
  createdAt: new Date('2024-01-01'),
};

const validBody = {
  tradeType: 'plumber',
  title: 'Fix leaking tap',
  description: 'Kitchen tap drips constantly',
  postcode: 'SW1A1AA',
  budgetCap: 40,
};

/** Minimal Express app that injects req.user and mounts one handler. */
function buildApp(handler: express.RequestHandler, user: User = customerUser) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = user;
    next();
  });
  app.post('/', handler);
  app.get('/', handler);
  app.get('/:id', handler);
  app.patch('/', handler);
  return supertest(app);
}

describe('POST /jobs', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with the created job', async () => {
    mockCreateExec.mockResolvedValue(mockJob);

    const res = await buildApp(createJob).post('/').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.id).toBe('job-1');
    expect(res.body.budgetCap).toBe(40);
    expect(res.body.status).toBe('open');
  });

  it('does not expose lat or lng in the response', async () => {
    mockCreateExec.mockResolvedValue(mockJob);

    const res = await buildApp(createJob).post('/').send(validBody);

    expect(res.body.lat).toBeUndefined();
    expect(res.body.lng).toBeUndefined();
  });

  it('returns 400 when budgetCap exceeds £50', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockCreateExec.mockRejectedValue(new ValidationError('budgetCap cannot exceed £50'));

    const res = await buildApp(createJob).post('/').send({ ...validBody, budgetCap: 51 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('£50');
  });

  it('returns 400 when a required field is missing', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockCreateExec.mockRejectedValue(new ValidationError('title is required'));

    const res = await buildApp(createJob).post('/').send({ ...validBody, title: '' });

    expect(res.status).toBe(400);
  });
});

describe('GET /jobs/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the job', async () => {
    mockGetExec.mockResolvedValue(mockJob);

    const res = await buildApp(getJobById).get('/job-1');

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('job-1');
    expect(res.body.tradeType).toBe('plumber');
  });

  it('returns 404 when the job does not exist', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockGetExec.mockRejectedValue(new NotFoundError('Job not found'));

    const res = await buildApp(getJobById).get('/missing-id');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Job not found');
  });
});

describe('GET /jobs (mine=true)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the customer job list', async () => {
    mockListExec.mockResolvedValue([mockJob]);

    const res = await buildApp(listMyJobs).get('/');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].id).toBe('job-1');
  });

  it('returns an empty array when the customer has no jobs', async () => {
    mockListExec.mockResolvedValue([]);

    const res = await buildApp(listMyJobs).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
