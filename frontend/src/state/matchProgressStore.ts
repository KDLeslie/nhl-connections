/* Purpose: Track UC-45 match progression updates for accepted submissions. */

export interface MatchProgressState {
  chainPlayerIds: string[];
  currentPlayerId: string | null;
  turnId: string | null;
}

export function createInitialMatchProgressState(): MatchProgressState {
  return {
    chainPlayerIds: [],
    currentPlayerId: null,
    turnId: null
  };
}

function reduceAccepted(
  state: MatchProgressState,
  payload: { canonicalPlayerId: string; turnId?: string | null }
): MatchProgressState {
  return {
    chainPlayerIds: [...state.chainPlayerIds, payload.canonicalPlayerId],
    currentPlayerId: payload.canonicalPlayerId,
    turnId: payload.turnId ?? state.turnId
  };
}

/**
 * Create a lightweight match progress store for accepted submissions.
 */
export function createMatchProgressStore() {
  let state = createInitialMatchProgressState();
  const listeners = new Set<(nextState: MatchProgressState) => void>();

  function setState(nextState: MatchProgressState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    applyAccepted(payload: { canonicalPlayerId: string; turnId?: string | null }) {
      setState(reduceAccepted(state, payload));
    },
    getState() {
      return state;
    },
    reset(nextState = createInitialMatchProgressState()) {
      setState(nextState);
    },
    subscribe(listener: (nextState: MatchProgressState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
