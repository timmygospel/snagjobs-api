/**
 * Lifecycle states a job can be in.
 *
 * open       – posted, awaiting a trader
 * accepted   – a trader has claimed the job
 * completed  – the customer has marked the job as done
 * cancelled  – the job was withdrawn before completion
 */
export type JobStatus = 'open' | 'accepted' | 'completed' | 'cancelled';

/**
 * Job domain entity.
 *
 * lat and lng are stored in the database for the matching engine but are
 * intentionally absent from this type – they are infrastructure details
 * and must never appear in API responses.
 */
export interface Job {
  id: string;
  customerId: string;
  tradeType: string;
  title: string;
  description: string;
  postcode: string;
  budgetCap: number;
  status: JobStatus;
  acceptedTraderId: string | null;
  createdAt: Date;
}
