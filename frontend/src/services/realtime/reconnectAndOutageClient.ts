/* Purpose: Model UC-40 reconnect retries, terminal unsynchronized state, and outage retry messaging for the UI. */

export interface ReconnectState {
  attemptCount: number;
  canRetry: boolean;
  mode: 'connected' | 'reconnecting' | 'unsynchronized';
  retryMessage: string | null;
}

const RETRY_INTERVALS_SECONDS = [1, 2, 4, 8, 15];

/**
 * Create the initial reconnect/outage state.
 */
export function createInitialReconnectState(): ReconnectState {
  return {
    attemptCount: 0,
    canRetry: true,
    mode: 'connected',
    retryMessage: null
  };
}

/**
 * Move the client into the next reconnect attempt or the terminal unsynchronized state.
 */
export function applyReconnectAttempt(currentState: ReconnectState): ReconnectState {
  const nextAttemptCount = currentState.attemptCount + 1;
  if (nextAttemptCount > RETRY_INTERVALS_SECONDS.length) {
    return {
      attemptCount: nextAttemptCount,
      canRetry: false,
      mode: 'unsynchronized',
      retryMessage: 'Reconnect attempts exhausted. Retry manually to resync match state.'
    };
  }

  return {
    attemptCount: nextAttemptCount,
    canRetry: true,
    mode: 'reconnecting',
    retryMessage: `Reconnect attempt ${nextAttemptCount} scheduled in ${
      RETRY_INTERVALS_SECONDS[nextAttemptCount - 1]
    }s.`
  };
}

/**
 * Apply explicit outage feedback from a rejected state-changing action.
 */
export function applyOutageRejectedState(
  reason = 'service temporarily unavailable',
  retryCondition = 'retry after service recovery is confirmed'
): ReconnectState {
  return {
    attemptCount: 0,
    canRetry: true,
    mode: 'reconnecting',
    retryMessage: `${reason}; ${retryCondition}.`
  };
}

/**
 * Return to the connected state after a successful resync.
 */
export function applyReconnectRecoveredState(): ReconnectState {
  return createInitialReconnectState();
}
