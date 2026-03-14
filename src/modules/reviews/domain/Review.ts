/**
 * Review domain entity.
 *
 * A review is left by the customer once a job has been completed.
 * rating is an integer 1–5 enforced at the DB level.
 */
export interface Review {
  id: string;
  jobId: string;
  traderId: string;
  customerId: string;
  rating: number;
  text: string | null;
  createdAt: Date;
}
