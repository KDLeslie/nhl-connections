/* Purpose: Define the normalized player-facing competitive-rating projection shape for UC-25 contexts. */

/**
 * Build a display projection for one competitive-rating context.
 * @param {{
 *   accountId: string,
 *   displayContext: 'competitive_profile' | 'ranked_queue' | 'ranked_match',
 *   capturedAt: string,
 *   eloRating?: number | null,
 *   warningState?: 'none' | 'temporary_unavailable' | 'account_required'
 * }} options
 */
export function createCompetitiveRatingDisplayProjection({
  accountId,
  displayContext,
  capturedAt,
  eloRating = null,
  warningState = 'none'
}) {
  return {
    accountId,
    capturedAt,
    displayContext,
    eloRating,
    warningState
  };
}
