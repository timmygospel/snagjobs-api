import { Message } from '../../domain/Message';
import { IMessageRepository } from '../../repositories/IMessageRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { IJobInterestRepository } from '@modules/jobs/repositories/IJobInterestRepository';
import { ForbiddenError, NotFoundError } from '@common/errors/AppError';

/**
 * GetMessagesUseCase
 *
 * Returns all messages for a job in chronological order.
 *
 * Access rules mirror SendMessageUseCase:
 *   - The job's customer can always read.
 *   - A trader can read only if they have a non-rejected interest record.
 *
 * Throws:
 *   NotFoundError  – the job does not exist
 *   ForbiddenError – the requester is not authorised to read this job's messages
 */
export class GetMessagesUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly jobRepository: IJobRepository,
    private readonly jobInterestRepository: IJobInterestRepository,
  ) {}

  /**
   * Executes the use case.
   * Returns messages ordered oldest → newest.
   */
  async execute(jobId: string, requesterId: string): Promise<Message[]> {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    const isCustomer = job.customerId === requesterId;

    if (!isCustomer) {
      const interest = await this.jobInterestRepository.findByJobAndTrader(jobId, requesterId);

      if (!interest || interest.status === 'rejected') {
        throw new ForbiddenError('You are not authorised to view messages on this job');
      }
    }

    return this.messageRepository.findByJobId(jobId);
  }
}
