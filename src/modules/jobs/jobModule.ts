import pool from '@infra/database/client';
import { JobRepository } from './infra/JobRepository';
import { JobInterestRepository } from './infra/JobInterestRepository';
import { PostcodeCacheRepository } from '@infra/geocoding/PostcodeCacheRepository';
import { PostcodesIoGeocoder } from '@infra/geocoding/PostcodesIoGeocoder';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { matchingService } from '@modules/matching/matchingModule';
import { CreateJobUseCase } from './useCases/createJob/CreateJobUseCase';
import { GetJobByIdUseCase } from './useCases/getJobById/GetJobByIdUseCase';
import { ListMyJobsUseCase } from './useCases/listMyJobs/ListMyJobsUseCase';
import { ExpressInterestUseCase } from './useCases/expressInterest/ExpressInterestUseCase';
import { AcceptJobUseCase } from './useCases/acceptJob/AcceptJobUseCase';
import { ListTraderJobsUseCase } from './useCases/listTraderJobs/ListTraderJobsUseCase';
import { CompleteJobUseCase } from './useCases/completeJob/CompleteJobUseCase';
import { notificationQueue } from '@infra/queue/queueModule';

/**
 * Composition root for the jobs module.
 * Wires together infrastructure and application layers and exports singleton
 * use case instances for the controller to consume.
 */
const jobRepository = new JobRepository(pool);
const jobInterestRepository = new JobInterestRepository(pool);
const postcodeCacheRepository = new PostcodeCacheRepository(pool);
const geocoder = new PostcodesIoGeocoder();
const geocodingService = new GeocodingService(geocoder, postcodeCacheRepository);

export const createJobUseCase = new CreateJobUseCase(jobRepository, geocodingService, notificationQueue);
export const getJobByIdUseCase = new GetJobByIdUseCase(jobRepository);
export const listMyJobsUseCase = new ListMyJobsUseCase(jobRepository);
export const expressInterestUseCase = new ExpressInterestUseCase(
  jobRepository,
  jobInterestRepository,
  matchingService,
);
export const acceptJobUseCase = new AcceptJobUseCase(jobRepository, jobInterestRepository);
export const listTraderJobsUseCase = new ListTraderJobsUseCase(jobInterestRepository);
export const completeJobUseCase = new CompleteJobUseCase(jobRepository);
