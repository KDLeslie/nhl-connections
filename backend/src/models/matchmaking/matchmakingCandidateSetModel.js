/* Purpose: Capture ranked matchmaking candidate-evaluation outcomes for UC-28 reviewability. */

export const MATCHMAKING_SELECTION_REASON = Object.freeze({
  BEST_CONNECTION_WITHIN_BAND: 'best_connection_within_band',
  ONLY_ELIGIBLE_OPPONENT: 'only_eligible_opponent',
  PREFERRED_PROVISIONAL_OPPONENT: 'preferred_provisional_opponent'
});

/**
 * Create one candidate-set evaluation record.
 * @param {{
 *   activeBandLevel: number,
 *   candidateSetId: string,
 *   eligibleOpponentIds: string[],
 *   evaluatedAt: string,
 *   preferredOpponentConnectionRank?: number | null,
 *   preferredOpponentEloDifference?: number | null,
 *   preferredOpponentId?: string | null,
 *   requestId: string,
 *   selectionReason?: string | null
 * }} options
 */
export function createMatchmakingCandidateSet({
  activeBandLevel,
  candidateSetId,
  eligibleOpponentIds,
  evaluatedAt,
  preferredOpponentConnectionRank = null,
  preferredOpponentEloDifference = null,
  preferredOpponentId = null,
  requestId,
  selectionReason = null
}) {
  return {
    activeBandLevel,
    candidateSetId,
    eligibleOpponentCount: eligibleOpponentIds.length,
    eligibleOpponentIds: [...eligibleOpponentIds],
    evaluatedAt,
    preferredOpponentConnectionRank,
    preferredOpponentEloDifference,
    preferredOpponentId,
    requestId,
    selectionReason
  };
}
