import { Message } from '../domain/Message';

/**
 * Repository interface for the messages table.
 */
export interface IMessageRepository {
  /**
   * Returns all messages for a job in chronological order (oldest first).
   */
  findByJobId(jobId: string): Promise<Message[]>;

  /**
   * Inserts a new message and returns the created record.
   */
  create(data: { jobId: string; senderId: string; body: string }): Promise<Message>;
}
