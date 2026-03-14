import supertest from 'supertest';

// Prevent queueModule from creating a real BullMQ Queue (and Redis connection)
// when the full app is loaded.
jest.mock('@infra/queue/queueModule', () => ({
  notificationQueue: { addJobCreated: jest.fn().mockResolvedValue(undefined) },
}));

import createApp from '../../../app';
import * as dbClient from '@infra/database/client';

const app = createApp();
const request = supertest(app);

describe('GET /health', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns 200 with status ok when the database is reachable', async () => {
    // Arrange – mock the DB check so no real connection is needed
    jest.spyOn(dbClient, 'checkDatabaseConnection').mockResolvedValueOnce(undefined);

    // Act
    const res = await request.get('/health');

    // Assert
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });

  it('returns 503 with status error when the database is unreachable', async () => {
    // Arrange – simulate a database connection failure
    jest
      .spyOn(dbClient, 'checkDatabaseConnection')
      .mockRejectedValueOnce(new Error('Connection refused'));

    // Act
    const res = await request.get('/health');

    // Assert
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('error');
    expect(res.body.message).toBe('Database unavailable');
    expect(res.body.timestamp).toBeDefined();
  });
});
