import { Request, Response } from 'express';
import { handleError } from '@common/errors/handleError';
import { getTraderPublicProfileUseCase } from './traderModule';
import { TraderProfile } from './domain/TraderProfile';

/**
 * Formats a TraderProfile for the public GET /traders/:id response.
 * lat and lng are never on the domain type; this formatter makes the
 * public field set explicit.
 */
function formatPublicProfile(profile: TraderProfile) {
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
  };
}

/**
 * GET /traders/:id
 * Returns the public profile of a trader.
 * No authentication required – anyone can view trader ratings and service areas.
 * Returns 404 if the trader has not created a profile.
 */
export async function getTraderPublicProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await getTraderPublicProfileUseCase.execute(req.params.id);
    res.status(200).json(formatPublicProfile(profile));
  } catch (err) {
    handleError(res, err);
  }
}
