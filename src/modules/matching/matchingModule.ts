import pool from '@infra/database/client';
import { MatchingRepository } from './repositories/MatchingRepository';
import { MatchingService } from './MatchingService';

/**
 * Composition root for the matching module.
 * Exports a singleton MatchingService instance for use by:
 *   - Phase 6: job acceptance (eligibility check)
 *   - Phase 9: BullMQ worker (find traders to notify)
 */
const matchingRepository = new MatchingRepository(pool);

export const matchingService = new MatchingService(matchingRepository);
