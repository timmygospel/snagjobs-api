import { Worker, Job as BullJob } from 'bullmq';
import { MatchingService } from '@modules/matching/MatchingService';
import { JobCreatedPayload } from './INotificationQueue';
import { JOB_CREATED_EVENT, QUEUE_NAME } from './JobNotificationQueue';

/**
 * BullMQ worker that processes job-notification events.
 *
 * job.created – runs the matching engine to find eligible traders and logs
 *               their IDs. Real push delivery (email, SMS, WebSocket) would
 *               replace or extend the logging step.
 *
 * The worker is intentionally decoupled from the queue module so it can be
 * constructed with a test-friendly MatchingService in specs.
 */
export class NotificationWorker {
  private readonly worker: Worker;

  constructor(
    private readonly matchingService: MatchingService,
    connection: { host: string; port: number },
  ) {
    this.worker = new Worker(QUEUE_NAME, this.process.bind(this), { connection });

    this.worker.on('completed', (job: BullJob) => {
      console.log(`[worker] completed job ${job.id} (${job.name})`);
    });

    this.worker.on('failed', (job: BullJob | undefined, err: Error) => {
      console.error(`[worker] failed job ${job?.id} (${job?.name}):`, err.message);
    });
  }

  /**
   * Processes a single BullMQ job.
   * Only job.created events are handled; unknown events are ignored.
   */
  private async process(bullJob: BullJob): Promise<void> {
    if (bullJob.name === JOB_CREATED_EVENT) {
      const { jobId } = bullJob.data as JobCreatedPayload;

      const traderIds = await this.matchingService.findMatchingTraders(jobId);

      console.log(
        `[notification] job.created jobId=${jobId} → ${traderIds.length} trader(s) matched: ${traderIds.join(', ')}`,
      );

      // TODO: replace with real push notifications (email / SMS / WebSocket)
    }
  }

  /**
   * Gracefully shuts down the worker.
   */
  async close(): Promise<void> {
    await this.worker.close();
  }
}
