/* Purpose: Track UC-46 reconnect lifecycle and rejection messaging on the client. */

export type ReconnectPhase =
  | 'idle'
  | 'reconnecting'
  | 'resyncing'
  | 'in_sync'
  | 'rejected_identity_mismatch'
  | 'rejected_match_not_active'
  | 'rejected_timer_expired';

export interface ReconnectLifecycleState {
  lastUpdatedAt: string | null;
  message: string | null;
  phase: ReconnectPhase;
}

export function createInitialReconnectLifecycleState(): ReconnectLifecycleState {
  return {
    lastUpdatedAt: null,
    message: null,
    phase: 'idle'
  };
}

export function createReconnectLifecycleStore({
  now = () => new Date()
}: {
  now?: () => Date;
} = {}) {
  let state = createInitialReconnectLifecycleState();
  const listeners = new Set<(nextState: ReconnectLifecycleState) => void>();

  function setState(nextState: ReconnectLifecycleState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  function stamp(phase: ReconnectPhase, message: string | null) {
    const next = {
      lastUpdatedAt: now().toISOString(),
      message,
      phase
    };
    setState(next);
    return next;
  }

  return {
    beginReconnect() {
      return stamp('reconnecting', 'Reconnecting to match...');
    },
    getState() {
      return state;
    },
    markInSync() {
      return stamp('in_sync', 'Reconnect complete.');
    },
    markRejected(reason: ReconnectPhase, message: string) {
      return stamp(reason, message);
    },
    markResyncing() {
      return stamp('resyncing', 'Resynchronizing match state...');
    },
    reset() {
      setState(createInitialReconnectLifecycleState());
    },
    subscribe(listener: (nextState: ReconnectLifecycleState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
