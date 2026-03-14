import { JobInterest } from '../../domain/JobInterest';
import { IJobRepository } from '../../repositories/IJobRepository';
import { IJobInterestRepository } from '../../repositories/IJobInterestRepository';
import { MatchingService } from '@modules/matching/MatchingService';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Input DTO for expressing interest in a job.
 */
export interface ExpressInterestDTO {
  jobId: string;
  traderUserId: string;
}

/**
 * ExpressInterestUseCase
 *
 * Allows an eligible trader to mark themselves as interested in an open job.
 * This is the first step before a job can be accepted.
 *
 * Throws:
 *   NotFoundError   – the job does not exist
 *   ValidationError – the job is not open
 *   ForbiddenError  – the trader is not eligible for this job
 *   ConflictError   – the trader has already expressed interest
 */
export class ExpressInterestUseCase {
  constructor(
    private readonly jobRepository: IJobRepository,
    private readonly jobInterestRepository: IJobInterestRepository,
    private readonly matchingService: MatchingService,
  ) {}

  /**
   * Executes the use case.
   * Returns the created JobInterest record.
   */
  async execute(dto: ExpressInterestDTO): Promise<JobInterest> {
    // Verify the job exists
    const job = await this.jobRepository.findById(dto.jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Job must be open – traders cannot express interest in accepted or closed jobs
    if (job.status !== 'open') {
      throw new ValidationError('Cannot express interest in a job that is not open');
    }

    // Trader must be eligible (right trade type and within service area)
    const eligible = await this.matchingService.isTraderEligible(dto.traderUserId, dto.jobId);
    if (!eligible) {
      throw new ForbiddenError('You are not eligible for this job');
    }

    // Prevent duplicate interest records
    const existing = await this.jobInterestRepository.findByJobAndTrader(
      dto.jobId,
      dto.traderUserId,
    );
    if (existing) {
      throw new ConflictError('You have already expressed interest in this job');
    }

    return this.jobInterestRepository.create({
      jobId: dto.jobId,
      traderId: dto.traderUserId,
    });
  }
}
