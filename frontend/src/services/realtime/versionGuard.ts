/* Purpose: Reject stale authoritative UC-40 updates and keep the highest applied version per match. */

export interface AuthoritativeStateEvent<TState extends Record<string, unknown>> {
  eventType: 'authoritative_state_updated';
  payload: {
    batchWindowMs: number;
    batched: boolean;
    matchId: string;
    publishedAt: string;
    state: TState & {
      stateVersion: number;
    };
    stateVersion: number;
  };
}

export interface VersionGuardState<TState extends Record<string, unknown>> {
  highestAppliedVersion: number;
  latestState: (TState & {
    stateVersion: number;
  }) | null;
}

/**
 * Create an initial version-guard state.
 */
export function createInitialVersionGuardState<TState extends Record<string, unknown>>(): VersionGuardState<TState> {
  return {
    highestAppliedVersion: -1,
    latestState: null
  };
}

/**
 * Apply one authoritative update if it is not stale.
 */
export function applyAuthoritativeStateEvent<TState extends Record<string, unknown>>(
  currentState: VersionGuardState<TState>,
  event: AuthoritativeStateEvent<TState>
): VersionGuardState<TState> {
  if (event.payload.stateVersion < currentState.highestAppliedVersion) {
    return currentState;
  }

  return {
    highestAppliedVersion: event.payload.stateVersion,
    latestState: event.payload.state
  };
}
