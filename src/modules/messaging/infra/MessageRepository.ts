import { Pool } from 'pg';
import { Message } from '../domain/Message';
import { IMessageRepository } from '../repositories/IMessageRepository';

/**
 * PostgreSQL implementation of IMessageRepository.
 */
export class MessageRepository implements IMessageRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Maps a raw messages row to the Message domain object.
   */
  private mapRow(row: Record<string, unknown>): Message {
    return {
      id: row.id as string,
      jobId: row.job_id as string,
      senderId: row.sender_id as string,
      body: row.body as string,
      createdAt: row.created_at as Date,
    };
  }

  /**
   * Fetches all messages for a job in ascending chronological order.
   */
  async findByJobId(jobId: string): Promise<Message[]> {
    const result = await this.pool.query(
      'SELECT * FROM messages WHERE job_id = $1 ORDER BY created_at ASC',
      [jobId],
    );

    return result.rows.map((row) => this.mapRow(row));
  }

  /**
   * Inserts a new message and returns the created record.
   */
  async create(data: { jobId: string; senderId: string; body: string }): Promise<Message> {
    const result = await this.pool.query(
      `INSERT INTO messages (job_id, sender_id, body)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.jobId, data.senderId, data.body],
    );

    return this.mapRow(result.rows[0]);
  }
}
