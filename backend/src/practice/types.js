/* Purpose: Define shared single-player practice constants and payload mappers. */

export const PRACTICE_ATTEMPT_STATUS = Object.freeze({
  ABANDONED: 'abandoned',
  ACTIVE: 'active',
  COMPLETED: 'completed'
});

export const PRACTICE_COMPLETION_OUTCOME = Object.freeze({
  GAVE_UP: 'gave_up',
  SOLVED: 'solved'
});

export const PRACTICE_NEXT_STEP = Object.freeze({
  RETRY_SUBMISSION: 'retry_submission',
  SUBMIT_NEW_PLAYER: 'submit_new_player',
  SUBMIT_RECOGNIZED_PLAYER: 'submit_recognized_player',
  SUBMIT_VALID_TEAMMATE: 'submit_valid_teammate'
});

export const PRACTICE_REASON_CATEGORY = Object.freeze({
  DEPENDENCY_UNAVAILABLE: 'dependency_unavailable',
  INVALID_PLAYER: 'invalid_player',
  NOT_TEAMMATE: 'not_teammate',
  REPEATED_PLAYER: 'repeated_player'
});

export const PRACTICE_START_FAILURE_STATUS = Object.freeze({
  GENERATION_FAILED: 'challenge_generation_failed',
  GENERATION_TIMEOUT: 'challenge_generation_timeout'
});

export const PRACTICE_SUBMISSION_OUTCOME = Object.freeze({
  ACCEPTED: 'accepted',
  REJECTED_DEPENDENCY_UNAVAILABLE: 'rejected_dependency_unavailable',
  REJECTED_INVALID_PLAYER: 'rejected_invalid_player',
  REJECTED_NOT_TEAMMATE: 'rejected_not_teammate',
  REJECTED_REPEATED_PLAYER: 'rejected_repeated_player'
});

/**
 * Build the session-domain key that scopes one practice attempt owner.
 * @param {{
 *   guestSessionId?: string,
 *   role: string,
 *   sessionId?: string
 * }} actor
 */
export function buildPracticeSessionKey(actor) {
  if (actor.role === 'guest_user' && typeof actor.guestSessionId === 'string') {
    return `guest:${actor.guestSessionId}`;
  }

  if (actor.role === 'registered_user' && typeof actor.sessionId === 'string') {
    return `registered:${actor.sessionId}`;
  }

  throw new Error('A practice actor must carry either a guest session or registered session id.');
}

/**
 * Normalize one player projection into the public practice payload shape.
 * @param {{ displayName?: string, playerId?: string }} player
 */
export function toPracticePlayer(player) {
  return {
    displayName: player.displayName ?? player.playerId ?? 'Unknown Player',
    playerId: player.playerId ?? 'unknown-player'
  };
}

/**
 * Convert one persisted completion snapshot into the response payload.
 * @param {null | {
 *   completedAt: string,
 *   outcome?: string,
 *   shortestPathLength: number,
 *   stepCount: number
 * }} completionResult
 */
export function toPracticeCompletionResult(completionResult) {
  if (!completionResult) {
    return null;
  }

  return {
    completedAt: completionResult.completedAt,
    outcome: completionResult.outcome ?? PRACTICE_COMPLETION_OUTCOME.SOLVED,
    shortestPathLength: completionResult.shortestPathLength,
    stepCount: completionResult.stepCount
  };
}

/**
 * Build the shared current-state payload for one practice attempt.
 * @param {{
 *   attempt: {
 *     chainPlayerIds: string[],
 *     completionResult: null | {
 *       completedAt: string,
 *       shortestPathLength: number,
 *       stepCount: number
 *     },
 *     currentPlayerId: string,
 *     endPlayerId: string,
 *     practiceAttemptId: string,
 *     startPlayerId: string,
 *     status: string,
 *     stepCount: number
 *   },
 *   getPlayerById: (playerId: string) => { displayName: string, playerId: string }
 * }} options
 */
export function toPracticeStatePayload({ attempt, getPlayerById }) {
  return {
    chain: attempt.chainPlayerIds.map((playerId) => toPracticePlayer(getPlayerById(playerId))),
    completionResult: toPracticeCompletionResult(attempt.completionResult),
    currentPlayer: toPracticePlayer(getPlayerById(attempt.currentPlayerId)),
    endPlayer: toPracticePlayer(getPlayerById(attempt.endPlayerId)),
    practiceAttemptId: attempt.practiceAttemptId,
    startPlayer: toPracticePlayer(getPlayerById(attempt.startPlayerId)),
    status: attempt.status,
    stepCount: attempt.stepCount
  };
}

/**
 * Build the documented start payload for one active attempt.
 * @param {{
 *   attempt: Parameters<typeof toPracticeStatePayload>[0]['attempt'],
 *   getPlayerById: Parameters<typeof toPracticeStatePayload>[0]['getPlayerById']
 * }} options
 */
export function toPracticeStartPayload({ attempt, getPlayerById }) {
  const state = toPracticeStatePayload({
    attempt,
    getPlayerById
  });

  return {
    chain: state.chain,
    currentPlayer: state.currentPlayer,
    endPlayer: state.endPlayer,
    practiceAttemptId: state.practiceAttemptId,
    shortestPathLengthRevealed: false,
    startPlayer: state.startPlayer,
    status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
    stepCount: state.stepCount
  };
}

/**
 * Build the documented accepted-submission payload for one practice attempt.
 * @param {{
 *   attempt: Parameters<typeof toPracticeStatePayload>[0]['attempt'],
 *   getPlayerById: Parameters<typeof toPracticeStatePayload>[0]['getPlayerById']
 * }} options
 */
export function toAcceptedSubmissionPayload({ attempt, getPlayerById }) {
  const state = toPracticeStatePayload({
    attempt,
    getPlayerById
  });
  const payload = {
    attemptStatus: attempt.status,
    chain: state.chain,
    currentPlayer: state.currentPlayer,
    stepCount: state.stepCount,
    submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.ACCEPTED
  };

  if (state.completionResult) {
    payload.completionResult = state.completionResult;
  }

  return payload;
}
