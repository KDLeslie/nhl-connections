/* Purpose: Build server-authoritative match-context competitive-rating projections for UC-25. */
import { createCompetitiveRatingDisplayProjection } from '../../models/competitiveRating/competitiveRatingDisplayProjectionModel.js';

/**
 * Create the active-match projection service.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createCompetitiveRatingMatchProjectionService({ clock }) {
  return {
    createProjection({ accountId, eloRating, warningState = 'none' }) {
      return createCompetitiveRatingDisplayProjection({
        accountId,
        capturedAt: clock.now().toISOString(),
        displayContext: 'ranked_match',
        eloRating,
        warningState
      });
    }
  };
}
