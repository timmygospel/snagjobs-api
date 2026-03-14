import { Request, Response } from 'express';
import { handleError } from '@common/errors/handleError';
import {
  createTraderProfileUseCase,
  getTraderProfileUseCase,
  updateTraderProfileUseCase,
} from './traderModule';

/**
 * Formats a TraderProfile for the API response.
 * Excludes internal fields (lat, lng are never on the domain object,
 * but this makes the intent explicit).
 */
function formatProfile(profile: Awaited<ReturnType<typeof getTraderProfileUseCase.execute>>) {
  return {
    id: profile.id,
    userId: profile.userId,
    tradeType: profile.tradeType,
    serviceMode: profile.serviceMode,
    basePostcode: profile.basePostcode,
    radiusKm: profile.radiusKm,
    postcodes: profile.postcodes,
    availableNow: profile.availableNow,
    eveningsOnly: profile.eveningsOnly,
    ratingAvg: profile.ratingAvg,
    reviewCount: profile.reviewCount,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

/**
 * POST /trader/profile
 * Creates the authenticated trader's profile.
 * Returns 201 on success.
 */
export async function createProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await createTraderProfileUseCase.execute({
      userId: req.user!.id,
      tradeType: req.body.tradeType,
      serviceMode: req.body.serviceMode,
      basePostcode: req.body.basePostcode,
      radiusKm: req.body.radiusKm,
      postcodes: req.body.postcodes,
      availableNow: req.body.availableNow ?? true,
      eveningsOnly: req.body.eveningsOnly ?? false,
    });

    res.status(201).json(formatProfile(profile));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * GET /trader/profile
 * Returns the authenticated trader's profile.
 * Returns 404 if the profile has not been created yet.
 */
export async function getProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await getTraderProfileUseCase.execute(req.user!.id);
    res.status(200).json(formatProfile(profile));
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * PATCH /trader/profile
 * Partially updates the authenticated trader's profile.
 * Only the provided fields are changed; the rest remain as-is.
 */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await updateTraderProfileUseCase.execute(req.user!.id, {
      tradeType: req.body.tradeType,
      serviceMode: req.body.serviceMode,
      basePostcode: req.body.basePostcode,
      radiusKm: req.body.radiusKm,
      postcodes: req.body.postcodes,
      availableNow: req.body.availableNow,
      eveningsOnly: req.body.eveningsOnly,
    });

    res.status(200).json(formatProfile(profile));
  } catch (err) {
    handleError(res, err);
  }
}
