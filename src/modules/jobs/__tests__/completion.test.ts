import express from 'express';
import supertest from 'supertest';
import { completeJob, createReview } from '../jobController';
import { User } from '@modules/users/domain/User';
import { Job } from '../domain/Job';

/**
 * Controller tests for POST /jobs/:id/complete and POST /jobs/:id/review.
 * Module singletons are mocked; auth is bypassed via req.user injection.
 */

jest.mock('../jobModule', () => ({
  createJobUseCase: { execute: jest.fn() },
  getJobByIdUseCase: { execute: jest.fn() },
  listMyJobsUseCase: { execute: jest.fn() },
  expressInterestUseCase: { execute: jest.fn() },
  acceptJobUseCase: { execute: jest.fn() },
  listTraderJobsUseCase: { execute: jest.fn() },
  completeJobUseCase: { execute: jest.fn() },
}));

jest.mock('@modules/reviews/reviewModule', () => ({
  createReviewUseCase: { execute: jest.fn() },
}));

import { completeJobUseCase } from '../jobModule';
import { createReviewUseCase } from '@modules/reviews/reviewModule';

const mockCompleteExec = completeJobUseCase.execute as jest.Mock;
const mockReviewExec = createReviewUseCase.execute as jest.Mock;

const customerUser: User = {
  id: 'customer-1',
  oauthSubject: 'oauth|cust1',
  role: 'customer',
  email: 'alice@example.com',
  name: 'Alice',
  createdAt: new Date(),
};

const completedJob: Job = {
  id: 'job-1',
  customerId: 'customer-1',
  tradeType: 'plumber',
  title: 'Fix tap',
  description: 'Drip',
  postcode: 'SW1A1AA',
  budgetCap: 40,
  status: 'completed',
  acceptedTraderId: 'trader-1',
  createdAt: new Date('2024-01-01'),
};

const mockReview = {
  id: 'review-1',
  jobId: 'job-1',
  traderId: 'trader-1',
  customerId: 'customer-1',
  rating: 5,
  text: 'Brilliant!',
  createdAt: new Date('2024-01-02'),
};

function buildApp(handler: express.RequestHandler, user: User = customerUser) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = user; next(); });
  app.post('/:id/complete', handler);
  app.post('/:id/review', handler);
  return supertest(app);
}

describe('POST /jobs/:id/complete', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the completed job', async () => {
    mockCompleteExec.mockResolvedValue(completedJob);

    const res = await buildApp(completeJob).post('/job-1/complete');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
    expect(res.body.id).toBe('job-1');
  });

  it('returns 404 when the job does not exist', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockCompleteExec.mockRejectedValue(new NotFoundError('Job not found'));

    const res = await buildApp(completeJob).post('/missing/complete');

    expect(res.status).toBe(404);
  });

  it('returns 403 when the caller is not the job customer', async () => {
    const { ForbiddenError } = await import('@common/errors/AppError');
    mockCompleteExec.mockRejectedValue(new ForbiddenError('Only the customer can complete this job'));

    const res = await buildApp(completeJob).post('/job-1/complete');

    expect(res.status).toBe(403);
  });

  it('returns 400 when the job is not in accepted status', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockCompleteExec.mockRejectedValue(new ValidationError('Only accepted jobs can be completed'));

    const res = await buildApp(completeJob).post('/job-1/complete');

    expect(res.status).toBe(400);
  });
});

describe('POST /jobs/:id/review', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with the created review', async () => {
    mockReviewExec.mockResolvedValue(mockReview);

    const res = await buildApp(createReview).post('/job-1/review').send({ rating: 5, text: 'Brilliant!' });

    expect(res.status).toBe(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.traderId).toBe('trader-1');
  });

  it('returns 201 when text is omitted', async () => {
    mockReviewExec.mockResolvedValue({ ...mockReview, text: null });

    const res = await buildApp(createReview).post('/job-1/review').send({ rating: 4 });

    expect(res.status).toBe(201);
    expect(res.body.text).toBeNull();
  });

  it('returns 400 when rating is invalid', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockReviewExec.mockRejectedValue(new ValidationError('Rating must be an integer between 1 and 5'));

    const res = await buildApp(createReview).post('/job-1/review').send({ rating: 6 });

    expect(res.status).toBe(400);
  });

  it('returns 409 when a review already exists', async () => {
    const { ConflictError } = await import('@common/errors/AppError');
    mockReviewExec.mockRejectedValue(new ConflictError('A review has already been submitted for this job'));

    const res = await buildApp(createReview).post('/job-1/review').send({ rating: 5 });

    expect(res.status).toBe(409);
  });

  it('returns 400 when the job is not completed', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockReviewExec.mockRejectedValue(new ValidationError('Only completed jobs can be reviewed'));

    const res = await buildApp(createReview).post('/job-1/review').send({ rating: 5 });

    expect(res.status).toBe(400);
  });
});
