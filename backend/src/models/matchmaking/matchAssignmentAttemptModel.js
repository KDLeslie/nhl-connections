/* Purpose: Represent ranked-match assignment-attempt reservation and resolution states for UC-28. */

export const MATCH_ASSIGNMENT_ATTEMPT_STATE = Object.freeze({
  ABANDONED: 'abandoned',
  CREATION_FAILED: 'creation_failed',
  MATCH_CREATED: 'match_created',
  READY_FOR_CREATION: 'ready_for_creation',
  RESERVING_PLAYERS: 'reserving_players'
});

export const MATCH_ASSIGNMENT_FAILURE_REASON = Object.freeze({
  DUPLICATE_ASSIGNMENT_SUPPRESSED: 'duplicate_assignment_suppressed',
  ELIGIBILITY_CHANGED: 'eligibility_changed',
  PLAYER_BECAME_UNAVAILABLE: 'player_became_unavailable',
  SESSION_CREATION_FAILURE: 'session_creation_failure'
});

/**
 * Create one assignment-attempt runtime record.
 * @param {{
 *   assignmentAttemptId: string,
 *   attemptState?: string,
 *   failureReason?: string | null,
 *   matchId?: string | null,
 *   opponentRequestId: string,
 *   requestId: string,
 *   resolvedAt?: string | null,
 *   selectedAt: string,
 *   waitProgressPreserved?: boolean
 * }} options
 */
export function createMatchAssignmentAttempt({
  assignmentAttemptId,
  attemptState = MATCH_ASSIGNMENT_ATTEMPT_STATE.RESERVING_PLAYERS,
  failureReason = null,
  matchId = null,
  opponentRequestId,
  requestId,
  resolvedAt = null,
  selectedAt,
  waitProgressPreserved = false
}) {
  return {
    assignmentAttemptId,
    attemptState,
    failureReason,
    matchId,
    opponentRequestId,
    requestId,
    resolvedAt,
    selectedAt,
    waitProgressPreserved
  };
}
