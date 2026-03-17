/* Purpose: Define stable competitive-rating record helpers for UC-25 persistence and response mapping. */

export const COMPETITIVE_RATING_BASELINE = 1000;
export const COMPETITIVE_RATING_VISIBLE_CONTEXTS = Object.freeze([
  'competitive_profile',
  'ranked_queue',
  'ranked_match'
]);

/**
 * Build a normalized competitive-rating record view.
 * @param {{
 *   accountId: string,
 *   eloRating: number,
 *   initializedAt: string,
 *   lastRetrievedAt: string
 * }} options
 */
export function createCompetitiveRatingRecord({
  accountId,
  eloRating,
  initializedAt,
  lastRetrievedAt
}) {
  return {
    accountId,
    eloRating,
    initializedAt,
    lastRetrievedAt
  };
}

/**
 * Return true when the competitive-rating record is readable and complete.
 * @param {Record<string, unknown> | null | undefined} record
 */
export function isCompetitiveRatingRecordValid(record) {
  return Boolean(
    record &&
      typeof record.accountId === 'string' &&
      typeof record.eloRating === 'number' &&
      Number.isFinite(record.eloRating) &&
      typeof record.initializedAt === 'string'
  );
}
