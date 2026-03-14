/**
 * Message domain entity.
 * Represents a single chat message sent within the context of a job.
 * Messages are append-only and ordered by created_at ascending.
 */
export interface Message {
  id: string;
  jobId: string;
  senderId: string;
  body: string;
  createdAt: Date;
}
