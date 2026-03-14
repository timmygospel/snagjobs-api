import { Job, JobStatus } from '../domain/Job';

/**
 * Data required to insert a new job row.
 * lat/lng come from geocoding the postcode at write time – not from the client.
 */
export interface CreateJobData {
  customerId: string;
  tradeType: string;
  title: string;
  description: string;
  postcode: string;
  lat: number;
  lng: number;
  budgetCap: number;
}

/**
 * Repository interface for the jobs table.
 */
export interface IJobRepository {
  /**
   * Finds a single job by its primary key.
   * Returns null if no matching row exists.
   */
  findById(id: string): Promise<Job | null>;

  /**
   * Returns all jobs posted by a given customer, newest first.
   */
  findByCustomerId(customerId: string): Promise<Job[]>;

  /**
   * Inserts a new job row and returns the created record.
   */
  create(data: CreateJobData): Promise<Job>;

  /**
   * Updates the status of a job and returns the updated record.
   */
  updateStatus(id: string, status: JobStatus): Promise<Job>;
}
