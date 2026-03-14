import express from 'express';
import supertest from 'supertest';
import { SignJWT } from 'jose';
import { authenticate, resetVerifierCache } from '../authenticate';
import { User } from '@modules/users/domain/User';

/**
 * Unit tests for the authenticate middleware.
 *
 * The userModule singleton is mocked so the middleware's JWT validation and
 * user-lookup logic can be tested without a real database.
 * Tokens are signed with the JWT_SECRET set in src/test/setup.ts.
 */

// Mock the users module singleton before importing authenticate
jest.mock('@modules/users/userModule', () => ({
  findOrCreateUserUseCase: {
    execute: jest.fn(),
  },
}));

import { findOrCreateUserUseCase } from '@modules/users/userModule';

const mockExecute = findOrCreateUserUseCase.execute as jest.Mock;

const JWT_SECRET = process.env.JWT_SECRET!;

/** Signs a test token using the HS256 secret from the test setup file. */
async function signToken(payload: Record<string, unknown> = {}): Promise<string> {
  return new SignJWT({ sub: 'test-sub', email: 'test@example.com', name: 'Test User', ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(JWT_SECRET));
}

/** Builds a minimal Express app that runs authenticate then echoes req.user. */
function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.get('/test', authenticate, (req, res) => res.json(req.user));
  return app;
}

const mockUser: User = {
  id: 'user-1',
  oauthSubject: 'test-sub',
  role: 'customer',
  email: 'test@example.com',
  name: 'Test User',
  createdAt: new Date(),
};

describe('authenticate middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset cache so each test suite picks up the env var cleanly
    resetVerifierCache();
  });

  it('attaches the user to req.user when the token is valid', async () => {
    // Arrange
    mockExecute.mockResolvedValue(mockUser);
    const token = await signToken();
    const request = supertest(buildTestApp());

    // Act
    const res = await request.get('/test').set('Authorization', `Bearer ${token}`);

    // Assert
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(mockUser.id);
    expect(mockExecute).toHaveBeenCalledWith({
      oauthSubject: 'test-sub',
      email: 'test@example.com',
      name: 'Test User',
    });
  });

  it('returns 401 when no Authorization header is provided', async () => {
    const request = supertest(buildTestApp());

    const res = await request.get('/test');

    expect(res.status).toBe(401);
    expect(res.body.message).toBeDefined();
  });

  it('returns 401 when the token signature is invalid', async () => {
    const request = supertest(buildTestApp());

    const res = await request.get('/test').set('Authorization', 'Bearer not.a.valid.token');

    expect(res.status).toBe(401);
  });

  it('returns 401 when the Authorization header is malformed (no Bearer prefix)', async () => {
    const token = await signToken();
    const request = supertest(buildTestApp());

    const res = await request.get('/test').set('Authorization', token);

    expect(res.status).toBe(401);
  });
});
