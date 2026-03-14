import { Job } from '../../domain/Job';
import { IJobRepository } from '../../repositories/IJobRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { INotificationQueue } from '@infra/queue/INotificationQueue';
import { ValidationError } from '@common/errors/AppError';

const MAX_BUDGET_CAP = 50;

/**
 * Input DTO for creating a job.
 */
export interface CreateJobDTO {
  customerId: string;
  tradeType: string;
  title: string;
  description: string;
  postcode: string;
  budgetCap: number;
}

/**
 * CreateJobUseCase
 *
 * Validates the job fields, enforces the £50 budget cap, geocodes the
 * postcode to lat/lng (stored internally for matching), and persists the job.
 *
 * Throws:
 *   ValidationError – any field is invalid or budget exceeds £50
 */
export class CreateJobUseCase {
  constructor(
    private readonly jobRepository: IJobRepository,
    private readonly geocodingService: GeocodingService,
    private readonly notificationQueue: INotificationQueue,
  ) {}

  /**
   * Executes the use case.
   * Returns the newly created Job (without coordinates).
   */
  async execute(dto: CreateJobDTO): Promise<Job> {
    this.validate(dto);

    // Geocode the postcode to lat/lng for the matching engine
    const coords = await this.geocodingService.getCoordinates(dto.postcode);

    const job = await this.jobRepository.create({
      customerId: dto.customerId,
      tradeType: dto.tradeType,
      title: dto.title,
      description: dto.description,
      postcode: dto.postcode,
      lat: coords.lat,
      lng: coords.lng,
      budgetCap: dto.budgetCap,
    });

    // Enqueue the notification event so the worker can alert matching traders.
    // Failures are non-fatal – the job was already saved.
    await this.notificationQueue.addJobCreated({ jobId: job.id }).catch((err: unknown) => {
      console.error('[CreateJobUseCase] failed to enqueue job.created:', err);
    });

    return job;
  }

  /**
   * Validates all fields and enforces the £50 budget rule.
   */
  private validate(dto: CreateJobDTO): void {
    if (!dto.tradeType || dto.tradeType.trim() === '') {
      throw new ValidationError('tradeType is required');
    }

    if (!dto.title || dto.title.trim() === '') {
      throw new ValidationError('title is required');
    }

    if (!dto.description || dto.description.trim() === '') {
      throw new ValidationError('description is required');
    }

    if (!dto.postcode || dto.postcode.trim() === '') {
      throw new ValidationError('postcode is required');
    }

    if (dto.budgetCap === undefined || dto.budgetCap === null) {
      throw new ValidationError('budgetCap is required');
    }

    if (typeof dto.budgetCap !== 'number' || isNaN(dto.budgetCap)) {
      throw new ValidationError('budgetCap must be a number');
    }

    if (dto.budgetCap <= 0) {
      throw new ValidationError('budgetCap must be greater than 0');
    }

    if (dto.budgetCap > MAX_BUDGET_CAP) {
      throw new ValidationError(`budgetCap cannot exceed £${MAX_BUDGET_CAP}`);
    }
  }
}
