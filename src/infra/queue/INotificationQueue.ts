/**
 * Payload pushed onto the queue when a new job is created.
 */
export interface JobCreatedPayload {
  jobId: string;
}

/**
 * Abstraction over BullMQ so CreateJobUseCase can be tested without Redis.
 */
export interface INotificationQueue {
  /**
   * Enqueues a job.created notification.
   */
  addJobCreated(payload: JobCreatedPayload): Promise<void>;
}
