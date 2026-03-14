import { TraderProfile, ServiceMode } from '../../domain/TraderProfile';
import { ITraderProfileRepository } from '../../repositories/ITraderProfileRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { ConflictError, ValidationError } from '@common/errors/AppError';

/**
 * Input DTO for creating a trader profile.
 */
export interface CreateTraderProfileDTO {
  userId: string;
  tradeType: string;
  serviceMode: ServiceMode;
  /** Required when serviceMode is 'radius'. */
  basePostcode?: string;
  /** Required when serviceMode is 'radius'. Must be a positive number. */
  radiusKm?: number;
  /** Required when serviceMode is 'postcode'. Must be non-empty. */
  postcodes?: string[];
  availableNow: boolean;
  eveningsOnly: boolean;
}

/**
 * CreateTraderProfileUseCase
 *
 * Validates the incoming data, geocodes the base postcode for radius-mode
 * profiles (storing lat/lng internally), and inserts the new profile.
 *
 * Throws:
 *   ConflictError   – the trader already has a profile
 *   ValidationError – required fields are missing or invalid
 */
export class CreateTraderProfileUseCase {
  constructor(
    private readonly traderProfileRepository: ITraderProfileRepository,
    private readonly geocodingService: GeocodingService,
  ) {}

  /**
   * Executes the use case.
   * Returns the newly created TraderProfile.
   */
  async execute(dto: CreateTraderProfileDTO): Promise<TraderProfile> {
    // Ensure the trader hasn't already set up a profile
    const existing = await this.traderProfileRepository.findByUserId(dto.userId);
    if (existing) {
      throw new ConflictError('Trader profile already exists');
    }

    this.validate(dto);

    let lat: number | null = null;
    let lng: number | null = null;

    // Geocode the base postcode for radius-mode profiles
    if (dto.serviceMode === 'radius' && dto.basePostcode) {
      const coords = await this.geocodingService.getCoordinates(dto.basePostcode);
      lat = coords.lat;
      lng = coords.lng;
    }

    return this.traderProfileRepository.create({
      userId: dto.userId,
      tradeType: dto.tradeType,
      serviceMode: dto.serviceMode,
      basePostcode: dto.basePostcode ?? null,
      radiusKm: dto.radiusKm ?? null,
      lat,
      lng,
      postcodes: dto.postcodes ?? [],
      availableNow: dto.availableNow,
      eveningsOnly: dto.eveningsOnly,
    });
  }

  /**
   * Validates the DTO against the service-mode rules.
   * Radius mode: basePostcode and a positive radiusKm are required.
   * Postcode mode: at least one postcode is required.
   */
  private validate(dto: CreateTraderProfileDTO): void {
    if (!dto.tradeType || dto.tradeType.trim() === '') {
      throw new ValidationError('tradeType is required');
    }

    if (!['radius', 'postcode'].includes(dto.serviceMode)) {
      throw new ValidationError('serviceMode must be "radius" or "postcode"');
    }

    if (dto.serviceMode === 'radius') {
      if (!dto.basePostcode || dto.basePostcode.trim() === '') {
        throw new ValidationError('basePostcode is required for radius mode');
      }
      if (!dto.radiusKm || dto.radiusKm <= 0) {
        throw new ValidationError('radiusKm must be a positive number for radius mode');
      }
    }

    if (dto.serviceMode === 'postcode') {
      if (!dto.postcodes || dto.postcodes.length === 0) {
        throw new ValidationError('postcodes must be a non-empty array for postcode mode');
      }
    }
  }
}
