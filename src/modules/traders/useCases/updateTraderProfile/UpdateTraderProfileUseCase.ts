import { TraderProfile, ServiceMode } from '../../domain/TraderProfile';
import { ITraderProfileRepository } from '../../repositories/ITraderProfileRepository';
import { GeocodingService } from '@infra/geocoding/GeocodingService';
import { NotFoundError, ValidationError } from '@common/errors/AppError';

/**
 * Input DTO for patching a trader profile.
 * All fields are optional – only the provided fields are applied.
 */
export interface UpdateTraderProfileDTO {
  tradeType?: string;
  serviceMode?: ServiceMode;
  basePostcode?: string;
  radiusKm?: number;
  postcodes?: string[];
  availableNow?: boolean;
  eveningsOnly?: boolean;
}

/**
 * UpdateTraderProfileUseCase
 *
 * Merges the incoming patch with the existing profile, re-validates the
 * combined result, and re-geocodes the base postcode if it has changed.
 *
 * Throws:
 *   NotFoundError   – the trader does not have a profile yet
 *   ValidationError – the merged profile violates service-mode rules
 */
export class UpdateTraderProfileUseCase {
  constructor(
    private readonly traderProfileRepository: ITraderProfileRepository,
    private readonly geocodingService: GeocodingService,
  ) {}

  /**
   * Executes the use case.
   * Returns the updated TraderProfile.
   */
  async execute(userId: string, dto: UpdateTraderProfileDTO): Promise<TraderProfile> {
    const existing = await this.traderProfileRepository.findByUserId(userId);
    if (!existing) {
      throw new NotFoundError('Trader profile not found');
    }

    // Merge the patch on top of the existing profile to validate the full result
    const merged = {
      tradeType: dto.tradeType ?? existing.tradeType,
      serviceMode: dto.serviceMode ?? existing.serviceMode,
      basePostcode: dto.basePostcode ?? existing.basePostcode,
      radiusKm: dto.radiusKm ?? existing.radiusKm,
      postcodes: dto.postcodes ?? existing.postcodes,
    };

    this.validate(merged);

    // Re-geocode only when the base postcode has changed
    let lat: number | null | undefined = undefined;
    let lng: number | null | undefined = undefined;

    const postcodeChanged =
      merged.serviceMode === 'radius' &&
      dto.basePostcode !== undefined &&
      dto.basePostcode !== existing.basePostcode;

    if (postcodeChanged && merged.basePostcode) {
      const coords = await this.geocodingService.getCoordinates(merged.basePostcode);
      lat = coords.lat;
      lng = coords.lng;
    }

    // If switching away from radius mode, clear the coordinates
    if (dto.serviceMode === 'postcode') {
      lat = null;
      lng = null;
    }

    return this.traderProfileRepository.update(userId, {
      tradeType: dto.tradeType,
      serviceMode: dto.serviceMode,
      basePostcode: dto.basePostcode,
      radiusKm: dto.radiusKm,
      lat,
      lng,
      postcodes: dto.postcodes,
      availableNow: dto.availableNow,
      eveningsOnly: dto.eveningsOnly,
    });
  }

  /**
   * Validates the merged (existing + patch) profile state.
   * Ensures the mode-specific required fields are present after the update.
   */
  private validate(merged: {
    tradeType: string;
    serviceMode: ServiceMode;
    basePostcode: string | null;
    radiusKm: number | null;
    postcodes: string[];
  }): void {
    if (!merged.tradeType || merged.tradeType.trim() === '') {
      throw new ValidationError('tradeType cannot be empty');
    }

    if (merged.serviceMode === 'radius') {
      if (!merged.basePostcode || merged.basePostcode.trim() === '') {
        throw new ValidationError('basePostcode is required for radius mode');
      }
      if (!merged.radiusKm || merged.radiusKm <= 0) {
        throw new ValidationError('radiusKm must be a positive number for radius mode');
      }
    }

    if (merged.serviceMode === 'postcode') {
      if (!merged.postcodes || merged.postcodes.length === 0) {
        throw new ValidationError('postcodes must be a non-empty array for postcode mode');
      }
    }
  }
}
