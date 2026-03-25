/* Purpose: Coordinate timeout drift recovery by combining realtime hints with authoritative timeout resync snapshots. */
import type { MatchSessionContext } from '../connectionValidationApi';
import { getMatchTimeoutResync } from './timeoutApi';
import type { TimeoutRealtimeEvent } from './timeoutRealtime';
import {
  applyTimeoutResolved,
  applyTimeoutResyncSnapshot,
  markTimeoutResyncFailed,
  markTimeoutResyncing,
  type TimeoutViewState
} from './timeoutViewState';

/**
 * Apply one realtime timeout event directly to timeout view state.
 */
export function applyTimeoutRealtimeEvent(
  state: TimeoutViewState,
  event: TimeoutRealtimeEvent
): TimeoutViewState {
  if (event.eventType === 'timeout.resolved') {
    return applyTimeoutResolved(state, event.payload);
  }

  return markTimeoutResyncing(state);
}

/**
 * Fetch and apply one authoritative timeout resync snapshot.
 */
export async function requestTimeoutResync({
  currentState,
  matchId,
  sessionContext,
  turnId
}: {
  currentState: TimeoutViewState;
  matchId: string;
  sessionContext: MatchSessionContext;
  turnId?: string;
}): Promise<TimeoutViewState> {
  const resyncing = markTimeoutResyncing(currentState);

  try {
    const snapshot = await getMatchTimeoutResync(matchId, sessionContext, {
      turnId
    });

    return applyTimeoutResyncSnapshot(resyncing, snapshot);
  } catch {
    return markTimeoutResyncFailed(
      resyncing,
      'Unable to resync timeout state right now.'
    );
  }
}
