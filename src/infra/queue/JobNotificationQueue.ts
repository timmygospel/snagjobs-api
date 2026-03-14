import { Queue } from 'bullmq';
import { INotificationQueue, JobCreatedPayload } from './INotificationQueue';

export const QUEUE_NAME = 'job-notifications';
export const JOB_CREATED_EVENT = 'job.created';

/**
 * BullMQ implementation of INotificationQueue.
 *
 * Wraps a BullMQ Queue to decouple the use case layer from the BullMQ API.
 * The queue connection is passed in so it can be shared or configured
 * differently in tests.
 */
export class JobNotificationQueue implements INotificationQueue {
  private readonly queue: Queue;

  constructor(connection: { host: string; port: number } | ConstructorParameters<typeof Queue>[1]) {
    this.queue = new Queue(QUEUE_NAME, { connection: connection as never });
  }

  /**
   * Adds a job.created event to the queue.
   * BullMQ will persist the payload in Redis until the worker picks it up.
   */
  async addJobCreated(payload: JobCreatedPayload): Promise<void> {
    await this.queue.add(JOB_CREATED_EVENT, payload);
  }
}
