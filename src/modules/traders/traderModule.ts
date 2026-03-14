import pool from '@infra/database/client';
import { TraderProfileRepository } from './infra/TraderProfileRepository';
import { PostcodeCacheRepository } from '@infra/geocoding/PostcodeCacheRepository';
import { PostcodesIoGeocoder } from '@infra/geocoding/PostcodesIoGeocoder';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { CreateTraderProfileUseCase } from './useCases/createTraderProfile/CreateTraderProfileUseCase';
import { GetTraderProfileUseCase } from './useCases/getTraderProfile/GetTraderProfileUseCase';
import { UpdateTraderProfileUseCase } from './useCases/updateTraderProfile/UpdateTraderProfileUseCase';
import { GetTraderPublicProfileUseCase } from './useCases/getTraderPublicProfile/GetTraderPublicProfileUseCase';

/**
 * Composition root for the traders module.
 *
 * Wires together infrastructure and application layers and exports singleton
 * use case instances for the controller to consume.
 */
const traderProfileRepository = new TraderProfileRepository(pool);
const postcodeCacheRepository = new PostcodeCacheRepository(pool);
const geocoder = new PostcodesIoGeocoder();
const geocodingService = new GeocodingService(geocoder, postcodeCacheRepository);

export const createTraderProfileUseCase = new CreateTraderProfileUseCase(
  traderProfileRepository,
  geocodingService,
);

export const getTraderProfileUseCase = new GetTraderProfileUseCase(traderProfileRepository);

export const updateTraderProfileUseCase = new UpdateTraderProfileUseCase(
  traderProfileRepository,
  geocodingService,
);

export const getTraderPublicProfileUseCase = new GetTraderPublicProfileUseCase(
  traderProfileRepository,
);
