/* Purpose: Normalize UC-10 timeout and timer-resync payloads into deterministic frontend view state transitions. */

export interface TimeoutResultViewState {
  matchId: string;
  outcome: 'eliminated' | 'match_ended';
  participantId: string;
  reason: 'timeout';
  resolvedAt: string;
  winnerParticipantId: string | null;
}

export interface TimeoutResyncSnapshot {
  activeParticipantId: string;
  expiresAt: string;
  matchId: string;
  remainingMs: number;
  serverTimestamp: string;
  timeoutResult: TimeoutResultViewState | null;
  turnId: string;
  version: number;
}

export interface TimeoutViewState {
  eliminatedParticipantIds: string[];
  expiresAt: string | null;
  isSubmissionBlocked: boolean;
  lastResyncVersion: number;
  matchId: string;
  remainingMs: number;
  resyncState: 'failed' | 'idle' | 'resyncing';
  statusMessage: string | null;
  timeoutResult: TimeoutResultViewState | null;
  turnId: string;
}

function buildStatusMessage(timeoutResult: TimeoutResultViewState) {
  if (timeoutResult.outcome === 'match_ended') {
    if (timeoutResult.winnerParticipantId) {
      return `Match ended by timeout. Winner: ${timeoutResult.winnerParticipantId}.`;
    }

    return 'Match ended by timeout.';
  }

  return `${timeoutResult.participantId} was eliminated due to timeout.`;
}

/**
 * Create initial timeout UI state for one match turn.
 */
export function createInitialTimeoutViewState({
  matchId,
  turnId
}: {
  matchId: string;
  turnId: string;
}): TimeoutViewState {
  return {
    eliminatedParticipantIds: [],
    expiresAt: null,
    isSubmissionBlocked: false,
    lastResyncVersion: 0,
    matchId,
    remainingMs: 0,
    resyncState: 'idle',
    statusMessage: null,
    timeoutResult: null,
    turnId
  };
}

/**
 * Return true when one timeout result is present in view state.
 */
export function isTimeoutResolved(state: TimeoutViewState) {
  return state.timeoutResult !== null;
}

/**
 * Apply one timeout result to frontend state and block further submissions.
 */
export function applyTimeoutResolved(
  state: TimeoutViewState,
  timeoutResult: TimeoutResultViewState
): TimeoutViewState {
  const eliminated = new Set(state.eliminatedParticipantIds);
  eliminated.add(timeoutResult.participantId);

  return {
    ...state,
    eliminatedParticipantIds: [...eliminated],
    isSubmissionBlocked: true,
    resyncState: 'idle',
    statusMessage: buildStatusMessage(timeoutResult),
    timeoutResult
  };
}

/**
 * Apply one timer-resync snapshot from the authoritative backend.
 */
export function applyTimeoutResyncSnapshot(
  state: TimeoutViewState,
  snapshot: TimeoutResyncSnapshot
): TimeoutViewState {
  const nextState = {
    ...state,
    expiresAt: snapshot.expiresAt,
    lastResyncVersion: snapshot.version,
    remainingMs: snapshot.remainingMs,
    resyncState: 'idle' as const,
    statusMessage: null,
    turnId: snapshot.turnId
  };

  if (snapshot.timeoutResult) {
    return applyTimeoutResolved(nextState, snapshot.timeoutResult);
  }

  return {
    ...nextState,
    isSubmissionBlocked: false,
    timeoutResult: null
  };
}

/**
 * Mark timeout state as actively resyncing.
 */
export function markTimeoutResyncing(state: TimeoutViewState): TimeoutViewState {
  return {
    ...state,
    resyncState: 'resyncing',
    statusMessage: 'Resyncing timeout state...'
  };
}

/**
 * Mark timeout resync failure with a human-readable message.
 */
export function markTimeoutResyncFailed(
  state: TimeoutViewState,
  message: string
): TimeoutViewState {
  return {
    ...state,
    resyncState: 'failed',
    statusMessage: message
  };
}
