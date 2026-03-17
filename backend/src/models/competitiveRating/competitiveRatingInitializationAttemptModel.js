/* Purpose: Normalize first-time competitive-rating initialization attempt metadata for UC-25. */

/**
 * Build a competitive-rating initialization attempt value.
 * @param {{
 *   attemptId: string,
 *   accountId: string,
 *   requestedContext: 'competitive_profile' | 'ranked_queue' | 'ranked_match',
 *   attemptStatus: 'pending' | 'persisted' | 'failed_temporary',
 *   attemptedAt: string,
 *   baselineValueApplied?: number | null,
 *   resolvedAt?: string | null
 * }} options
 */
export function createCompetitiveRatingInitializationAttempt({
  attemptId,
  accountId,
  requestedContext,
  attemptStatus,
  attemptedAt,
  baselineValueApplied = null,
  resolvedAt = null
}) {
  return {
    accountId,
    attemptId,
    attemptStatus,
    attemptedAt,
    baselineValueApplied,
    requestedContext,
    resolvedAt
  };
}
