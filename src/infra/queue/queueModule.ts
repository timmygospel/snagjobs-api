import { JobNotificationQueue } from './JobNotificationQueue';

/**
 * Parses the REDIS_URL env var into host/port for BullMQ.
 * Falls back to localhost:6379 if the variable is not set.
 */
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

/**
 * Singleton queue instance used by the API process.
 * Import this wherever you need to enqueue notifications.
 */
export const notificationQueue = new JobNotificationQueue(redisConnection);
