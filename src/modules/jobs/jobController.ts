import { Request, Response } from 'express';
import { handleError } from '@common/errors/handleError';
import {
  createJobUseCase,
  getJobByIdUseCase,
  listMyJobsUseCase,
  expressInterestUseCase,
  acceptJobUseCase,
  listTraderJobsUseCase,
  completeJobUseCase,
} from './jobModule';
import { createReviewUseCase } from '@modules/reviews/reviewModule';
import { Job } from './domain/Job';
import { TraderJobView } from './repositories/IJobInterestRepository';

/**
 * Formats a Job for API responses.
 * lat and lng are never on the Job domain type, but this formatter makes
 * the intent explicit and provides a single place to adjust the shape.
 */
function formatJob(job: Job) {
  return {
    id: job.id,
    customerId: job.customerId,
    tradeType: job.tradeType,
    title: job.title,
    description: job.description,
    postcode: job.postcode,
    budgetCap: job.budgetCap,
    status: job.status,
    acceptedTraderId: job.acceptedTraderId,
    createdAt: job.createdAt,
  };
}

/**
 * POST /jobs
 * Creates a new job for the authenticated customer.
 * Returns 201 with the created job on success.
 */
export async function createJob(req: Request, res: Response): Promise<void> {
  try {
    const job = await createJobUseCase.execute({
      customerId: req.user!.id,
      tradeType: req.body.tradeType,
      title: req.body.title,
      description: req.body.description,
      postcode: req.body.postcode,
      budgetCap: req.body.budgetCap,
    });

    res.status(201).json(formatJob(job));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * GET /jobs/:id
 * Returns a single job by ID.
 * Accessible to any authenticated user (customers and traders).
 * Returns 404 if the job does not exist.
 */
export async function getJobById(req: Request, res: Response): Promise<void> {
  try {
    const job = await getJobByIdUseCase.execute(req.params.id);
    res.status(200).json(formatJob(job));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * GET /jobs
 * Returns all jobs posted by the authenticated customer, newest first.
 * Returns an empty array if the customer has no jobs.
 */
export async function listMyJobs(req: Request, res: Response): Promise<void> {
  try {
    const jobs = await listMyJobsUseCase.execute(req.user!.id);
    res.status(200).json(jobs.map(formatJob));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * POST /jobs/:id/interest
 * Allows an eligible trader to express interest in an open job.
 * Returns 201 with the created interest record.
 */
export async function expressInterest(req: Request, res: Response): Promise<void> {
  try {
    const interest = await expressInterestUseCase.execute({
      jobId: req.params.id,
      traderUserId: req.user!.id,
    });

    res.status(201).json({
      id: interest.id,
      jobId: interest.jobId,
      traderId: interest.traderId,
      status: interest.status,
      createdAt: interest.createdAt,
    });
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * POST /jobs/:id/accept
 * Allows a trader who expressed interest to atomically claim the job.
 * Returns 200 with the updated job on success.
 */
export async function acceptJob(req: Request, res: Response): Promise<void> {
  try {
    const job = await acceptJobUseCase.execute(req.params.id, req.user!.id);
    res.status(200).json(formatJob(job));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * POST /jobs/:id/complete
 * Marks an accepted job as completed.
 * Only the customer who posted the job may call this endpoint.
 * Returns 200 with the updated job.
 */
export async function completeJob(req: Request, res: Response): Promise<void> {
  try {
    const job = await completeJobUseCase.execute(req.params.id, req.user!.id);
    res.status(200).json(formatJob(job));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * POST /jobs/:id/review
 * Submits a rating and optional text review for a completed job.
 * Only the customer who posted the job may call this endpoint.
 * Returns 201 with the created review.
 */
export async function createReview(req: Request, res: Response): Promise<void> {
  try {
    const review = await createReviewUseCase.execute(
      req.params.id,
      req.user!.id,
      req.body.rating,
      req.body.text ?? null,
    );

    res.status(201).json({
      id: review.id,
      jobId: review.jobId,
      traderId: review.traderId,
      customerId: review.customerId,
      rating: review.rating,
      text: review.text,
      createdAt: review.createdAt,
    });
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * Formats a TraderJobView for the GET /trader/jobs response.
 */
function formatTraderJobView(view: TraderJobView) {
  return {
    jobId: view.jobId,
    title: view.title,
    tradeType: view.tradeType,
    description: view.description,
    postcode: view.postcode,
    budgetCap: view.budgetCap,
    jobStatus: view.jobStatus,
    acceptedTraderId: view.acceptedTraderId,
    customerId: view.customerId,
    jobCreatedAt: view.jobCreatedAt,
    interestStatus: view.interestStatus,
    interestCreatedAt: view.interestCreatedAt,
  };
}

/**
 * GET /trader/jobs
 * Returns all jobs the authenticated trader has expressed interest in,
 * with the current status of their interest and the job's status.
 */
export async function listTraderJobs(req: Request, res: Response): Promise<void> {
  try {
    const views = await listTraderJobsUseCase.execute(req.user!.id);
    res.status(200).json(views.map(formatTraderJobView));
  } catch (err) {
    handleError(res, err);
  }
}
