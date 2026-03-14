import express from 'express';
import supertest from 'supertest';
import { getMe } from '../userController';
import { User } from '../domain/User';

/**
 * Tests for GET /me.
 *
 * The authenticate middleware is bypassed here by injecting req.user directly.
 * This isolates the controller's behaviour from the auth layer, which is
 * tested separately in authenticate.test.ts.
 */

const mockUser: User = {
  id: 'user-uuid-1',
  oauthSubject: 'oauth|abc123',
  role: 'customer',
  email: 'alice@example.com',
  name: 'Alice',
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
};

/** Builds a minimal app that pre-loads req.user then calls the real controller. */
function buildApp(user: User | undefined = mockUser) {
  const app = express();
  app.use(express.json());
  // Simulate a successfully authenticated request by injecting req.user
  app.use((req, _res, next) => {
    req.user = user;
    next();
  });
  app.get('/me', getMe);
  return app;
}

describe('GET /me', () => {
  it('returns 200 with the user profile (excluding oauthSubject)', async () => {
    const res = await supertest(buildApp()).get('/me');

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(mockUser.id);
    expect(res.body.role).toBe(mockUser.role);
    expect(res.body.email).toBe(mockUser.email);
    expect(res.body.name).toBe(mockUser.name);
    expect(res.body.createdAt).toBeDefined();
    // oauthSubject must NOT be exposed
    expect(res.body.oauthSubject).toBeUndefined();
  });

  it('returns a trader role correctly', async () => {
    const traderUser: User = { ...mockUser, role: 'trader' };
    const res = await supertest(buildApp(traderUser)).get('/me');

    expect(res.status).toBe(200);
    expect(res.body.role).toBe('trader');
  });
});
