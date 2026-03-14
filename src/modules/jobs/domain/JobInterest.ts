/**
 * States a job_interest record can be in.
 *
 * interested – the trader has indicated they can do this job
 * accepted   – this trader was chosen; the job is now locked to them
 * rejected   – another trader accepted first; this interest was closed out
 */
export type InterestStatus = 'interested' | 'accepted' | 'rejected';

/**
 * JobInterest domain entity.
 * Represents a trader's intention to take on a specific job.
 */
export interface JobInterest {
  id: string;
  jobId: string;
  traderId: string;
  status: InterestStatus;
  createdAt: Date;
}
