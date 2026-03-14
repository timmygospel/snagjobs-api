import express from 'express';
import supertest from 'supertest';
import { sendMessage, getMessages } from '../messageController';
import { User } from '@modules/users/domain/User';

/**
 * Controller tests for POST/GET /jobs/:id/messages.
 * messageModule singletons are mocked; auth is bypassed via req.user injection.
 */

jest.mock('../messageModule', () => ({
  sendMessageUseCase: { execute: jest.fn() },
  getMessagesUseCase: { execute: jest.fn() },
}));

import { sendMessageUseCase, getMessagesUseCase } from '../messageModule';

const mockSend = sendMessageUseCase.execute as jest.Mock;
const mockGet = getMessagesUseCase.execute as jest.Mock;

const customerUser: User = {
  id: 'customer-1', oauthSubject: 'oauth|cust', role: 'customer',
  email: 'alice@example.com', name: 'Alice', createdAt: new Date(),
};

const mockMessage = {
  id: 'msg-1', jobId: 'job-1', senderId: 'customer-1', body: 'Hello', createdAt: new Date('2024-01-01'),
};

function buildApp(handler: express.RequestHandler, user: User = customerUser) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = user; next(); });
  // mergeParams equivalent: expose :id manually in tests
  app.post('/:id/messages', handler);
  app.get('/:id/messages', handler);
  return supertest(app);
}

describe('POST /jobs/:id/messages', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with the created message', async () => {
    mockSend.mockResolvedValue(mockMessage);

    const res = await buildApp(sendMessage).post('/job-1/messages').send({ body: 'Hello' });

    expect(res.status).toBe(201);
    expect(res.body.body).toBe('Hello');
    expect(res.body.jobId).toBe('job-1');
  });

  it('returns 403 when the sender is not authorised', async () => {
    const { ForbiddenError } = await import('@common/errors/AppError');
    mockSend.mockRejectedValue(new ForbiddenError('You are not authorised to send messages on this job'));

    const res = await buildApp(sendMessage).post('/job-1/messages').send({ body: 'Hi' });

    expect(res.status).toBe(403);
  });

  it('returns 400 when the body is empty', async () => {
    const { ValidationError } = await import('@common/errors/AppError');
    mockSend.mockRejectedValue(new ValidationError('Message body cannot be empty'));

    const res = await buildApp(sendMessage).post('/job-1/messages').send({ body: '' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the job does not exist', async () => {
    const { NotFoundError } = await import('@common/errors/AppError');
    mockSend.mockRejectedValue(new NotFoundError('Job not found'));

    const res = await buildApp(sendMessage).post('/job-1/messages').send({ body: 'Hello' });

    expect(res.status).toBe(404);
  });
});

describe('GET /jobs/:id/messages', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 200 with the message list', async () => {
    mockGet.mockResolvedValue([mockMessage]);

    const res = await buildApp(getMessages).get('/job-1/messages');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].body).toBe('Hello');
  });

  it('returns an empty array when there are no messages', async () => {
    mockGet.mockResolvedValue([]);

    const res = await buildApp(getMessages).get('/job-1/messages');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns 403 when the requester is not authorised', async () => {
    const { ForbiddenError } = await import('@common/errors/AppError');
    mockGet.mockRejectedValue(new ForbiddenError('You are not authorised to view messages on this job'));

    const res = await buildApp(getMessages).get('/job-1/messages');

    expect(res.status).toBe(403);
  });
});
