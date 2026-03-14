/**
 * Standalone worker process entry point.
 *
 * Run with:
 *   npx ts-node-dev -r tsconfig-paths/register src/worker.ts
 *
 * This process connects to Redis and processes job-notification events
 * enqueued by the API. It should run alongside (not inside) the API server.
 */

import dotenv from 'dotenv';

dotenv.config();

import { NotificationWorker } from '@infra/queue/NotificationWorker';
import { matchingService } from '@modules/matching/matchingModule';

function parseRedisUrl(url: string): { host: string; port: number } {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port || '6379', 10),
    };
  } catch {
    return { host: 'localhost', port: 6379 };
  }
}

const redisConnection = parseRedisUrl(process.env.REDIS_URL ?? 'redis://localhost:6379');

const worker = new NotificationWorker(matchingService, redisConnection);

console.log('[worker] listening for job-notification events...');

async function shutdown(): Promise<void> {
  console.log('[worker] shutting down...');
  await worker.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
