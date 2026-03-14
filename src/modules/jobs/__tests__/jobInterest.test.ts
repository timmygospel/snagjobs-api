import express from 'express';
import supertest from 'supertest';
import { expressInterest, acceptJob, listTraderJobs } from '../jobController';
import { User } from '@modules/users/domain/User';
import { Job } from '../domain/Job';
import { TraderJobView } from '../repositories/IJobInterestRepository';

/**
 * Controller tests for Phase 6 endpoints.
 * jobModule singletons are mocked; auth is bypassed via req.user injection.
 */

jest.mock('../jobModule', () => ({
  createJobUseCase: { execute: jest.fn() },
  getJobByIdUseCase: { execute: jest.fn() },
  listMyJobsUseCase: { execute: jest.fn() },
  expressInterestUseCase: { execute: jest.fn() },
  acceptJobUseCase: { execute: jest.fn() },
  listTraderJobsUseCase: { execute: jest.fn() },
}));

import {
  expressInterestUseCase,
  acceptJobUseCase,
  listTraderJobsUseCase,
} from '../jobModule';

const mockExpressExec = expressInterestUseCase.execute as jest.Mock;
const mockAcceptExec = acceptJobUseCase.execute as jest.Mock;
const mockListExec = listTraderJobsUseCase.execute as jest.Mock;

const traderUser: User = {
  id: 'trader-1',
  oauthSubject: 'oauth|trader1',
  role: 'trader',
  email: 'bob@example.com',
  name: 'Bob',
  createdAt: new Date(),
};

const acceptedJob: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Leaking kitchen tap',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'accepted',
  acceptedTraderId: 'trader-1',
  createdAt: new Date('2024-01-01'),
};

const mockView: TraderJobView = {
  jobId: 'job-1',
  title: 'Fix tap',
  tradeType: 'plumber',
  description: 'Leaking kitchen tap',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  jobStatus: 'open',
  acceptedTraderId: null,
  customerId: 'customer-1',
  jobCreatedAt: new Date('2024-01-01'),
  interestStatus: 'interested',
  interestCreatedAt: new Date('2024-01-01'),
};

function buildApp(handler: express.RequestHandler, user: User = traderUser) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = user; next(); });
  app.post('/:id/interest', handler);
  app.post('/:id/accept', handler);
  app.get('/', handler);
  return supertest(app);
}

describe('POST /jobs/:id/interest', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with the interest record', async () => {
    mockExpressExec.mockResolvedValue({
      id: 'interest-1', jobId: 'job-1', traderId: 'trader-1', status: 'interested', createdAt: new Date(),
    });

    const res = await buildApp(expressInterest).post('/job-1/interest');

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('interested');
    expect(res.body.jobId).toBe('job-1');
  });

  it('returns 409 when the trader has already expressed interest', async () => {
    const { ConflictError } = await import('@common/errors/AppError');
    mockExpressExec.mockRejectedValue(new ConflictError('You have already expressed interest in this job'));

    const res = await buildApp(expressInterest).post('/job-1/interest');

    expect(res.status).toBe(409);
  });

  it('returns 403 when the trader is not eligible', async () => {
    const { ForbiddenError } = await import('@common/errors/AppError');
    mockExpressExec.mockRejectedValue(new ForbiddenError('You are not eligible for this job'));

    const res = await buildApp(expressInterest).post('/job-1/interest');

    expect(res.status).toBe(403);
  });

  it('returns 400 when the job is not open', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockExpressExec.mockRejectedValue(new ValidationError('Cannot express interest in a job that is not open'));

    const res = await buildApp(expressInterest).post('/job-1/interest');

    expect(res.status).toBe(400);
  });
});

describe('POST /jobs/:id/accept', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the accepted job', async () => {
    mockAcceptExec.mockResolvedValue(acceptedJob);

    const res = await buildApp(acceptJob).post('/job-1/accept');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('accepted');
    expect(res.body.acceptedTraderId).toBe('trader-1');
  });

  it('returns 403 when the trader has not expressed interest', async () => {
    const { ForbiddenError } = await import('@common/errors/AppError');
    mockAcceptExec.mockRejectedValue(new ForbiddenError('You must express interest in a job before accepting it'));

    const res = await buildApp(acceptJob).post('/job-1/accept');

    expect(res.status).toBe(403);
  });

  it('returns 400 when the job is no longer open', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockAcceptExec.mockRejectedValue(new ValidationError('Job is no longer available for acceptance'));

    const res = await buildApp(acceptJob).post('/job-1/accept');

    expect(res.status).toBe(400);
  });
});

describe('GET /trader/jobs', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the trader job pipeline', async () => {
    mockListExec.mockResolvedValue([mockView]);

    const res = await buildApp(listTraderJobs).get('/');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].jobId).toBe('job-1');
    expect(res.body[0].interestStatus).toBe('interested');
  });

  it('returns an empty array when the trader has no jobs', async () => {
    mockListExec.mockResolvedValue([]);

    const res = await buildApp(listTraderJobs).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
