import { Message } from '../../domain/Message';
import { IMessageRepository } from '../../repositories/IMessageRepository';
import { IJobRepository } from '@modules/jobs/repositories/IJobRepository';
import { IJobInterestRepository } from '@modules/jobs/repositories/IJobInterestRepository';
import { ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Input DTO for sending a message.
 */
export interface SendMessageDTO {
  jobId: string;
  senderId: string;
  body: string;
}

/**
 * SendMessageUseCase
 *
 * Sends a message within the context of a job.
 *
 * Access rules:
 *   - The job's customer may always message.
 *   - A trader may message only if they have an interest record on the job
 *     (status: interested or accepted). This prevents cold-messaging.
 *
 * Throws:
 *   NotFoundError   – the job does not exist
 *   ValidationError – the message body is empty
 *   ForbiddenError  – the sender is not authorised to message on this job
 */
export class SendMessageUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly jobRepository: IJobRepository,
    private readonly jobInterestRepository: IJobInterestRepository,
  ) {}

  /**
   * Executes the use case.
   * Returns the created Message.
   */
  async execute(dto: SendMessageDTO): Promise<Message> {
    if (!dto.body || dto.body.trim() === '') {
      throw new ValidationError('Message body cannot be empty');
    }

    const job = await this.jobRepository.findById(dto.jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check the sender is authorised to message on this job
    const isCustomer = job.customerId === dto.senderId;

    if (!isCustomer) {
      // Trader must have expressed interest (interested or accepted) to message
      const interest = await this.jobInterestRepository.findByJobAndTrader(
        dto.jobId,
        dto.senderId,
      );

      if (!interest || interest.status === 'rejected') {
        throw new ForbiddenError('You are not authorised to send messages on this job');
      }
    }

    return this.messageRepository.create({
      jobId: dto.jobId,
      senderId: dto.senderId,
      body: dto.body.trim(),
    });
  }
}
