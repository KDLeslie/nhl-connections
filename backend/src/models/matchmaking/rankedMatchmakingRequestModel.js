/* Purpose: Define canonical ranked-matchmaking request states and constructors for UC-28. */

export const RANKED_MATCHMAKING_QUEUE_MODE = 'ranked_head_to_head';

export const RANKED_MATCHMAKING_REQUEST_STATUS = Object.freeze({
  CLOSED: 'closed',
  MATCHED: 'matched',
  QUEUED: 'queued',
  REQUEUED_AFTER_CREATION_FAILURE: 'requeued_after_creation_failure',
  RESERVED_FOR_ASSIGNMENT: 'reserved_for_assignment',
  SEARCHING_EXPANDED_BAND: 'searching_expanded_band',
  SEARCHING_INITIAL_BAND: 'searching_initial_band',
  TIMED_OUT: 'timed_out'
});

export const RANKED_MATCHMAKING_RATING_STATUS = Object.freeze({
  ESTABLISHED: 'established',
  PROVISIONAL: 'provisional',
  UNRATED: 'unrated'
});

const TERMINAL_STATES = new Set([
  RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED,
  RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT,
  RANKED_MATCHMAKING_REQUEST_STATUS.CLOSED
]);

/**
 * Return true when the ranked matchmaking state is terminal.
 * @param {string} searchState
 */
export function isTerminalRankedMatchmakingState(searchState) {
  return TERMINAL_STATES.has(searchState);
}

/**
 * Create one canonical ranked matchmaking request record.
 * @param {{
 *   enteredQueueAt: string,
 *   matchId?: string | null,
 *   participantId?: string | null,
 *   playerId: string,
 *   playerRole?: 'registered_user',
 *   queueMode?: 'ranked_head_to_head',
 *   ratingStatus: 'established' | 'provisional' | 'unrated',
 *   ratingValue?: number | null,
 *   requestId: string,
 *   searchState?: string,
 *   timeoutAt: string,
 *   waitProgressSeconds?: number
 * }} options
 */
export function createRankedMatchmakingRequest({
  enteredQueueAt,
  matchId = null,
  participantId = null,
  playerId,
  playerRole = 'registered_user',
  queueMode = RANKED_MATCHMAKING_QUEUE_MODE,
  ratingStatus,
  ratingValue = null,
  requestId,
  searchState = RANKED_MATCHMAKING_REQUEST_STATUS.QUEUED,
  timeoutAt,
  waitProgressSeconds = 0
}) {
  if (!enteredQueueAt || !timeoutAt) {
    throw new Error('enteredQueueAt and timeoutAt are required for ranked matchmaking requests.');
  }

  return {
    enteredQueueAt,
    lastStateChangedAt: enteredQueueAt,
    matchId,
    participantId,
    playerId,
    playerRole,
    queueMode,
    ratingStatus,
    ratingValue,
    requestId,
    searchState,
    timeoutAt,
    waitProgressSeconds
  };
}
