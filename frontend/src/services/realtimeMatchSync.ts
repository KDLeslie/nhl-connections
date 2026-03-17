/* Purpose: Normalize realtime UC-05 match events into typed callbacks for join and state synchronization UI. */

export interface MatchJoinAcceptedEvent {
  eventType: 'match.join.accepted';
  payload: {
    matchId: string;
    matchStatus: 'forming' | 'active' | 'paused';
    playerSlotId: string;
  };
}

export interface MatchJoinRejectedEvent {
  eventType: 'match.join.rejected';
  payload: {
    message: string;
    reason: string;
  };
}

export interface MatchStateSyncEvent {
  eventType: 'match.state.sync';
  payload: {
    sessionStateSnapshot: Record<string, unknown>;
  };
}

export type MatchRealtimeEvent =
  | MatchJoinAcceptedEvent
  | MatchJoinRejectedEvent
  | MatchStateSyncEvent;

/**
 * Build a typed realtime event dispatcher using an externally provided subscribe function.
 */
export function createRealtimeMatchSyncClient({
  subscribe
}: {
  subscribe: (listener: (event: MatchRealtimeEvent) => void) => () => void;
}) {
  return {
    subscribe(listener: (event: MatchRealtimeEvent) => void) {
      return subscribe(listener);
    }
  };
}
