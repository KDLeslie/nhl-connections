/* Purpose: Maintain the frontend UC-42 authoritative sync view, rejecting stale updates and tracking connection health. */

export type SyncEventType =
  | 'turn_changed'
  | 'timer_updated'
  | 'resync_snapshot'
  | 'connection_state_changed';

export interface SyncStateView {
  connectionState: 'connected' | 'reconnecting' | 'disconnected';
  lastAppliedVersion: number;
  matchId: string;
  requiredAction: 'none' | 'wait_for_reconnect_or_rejoin';
  syncState: 'in_sync' | 'resyncing' | 'disconnected_sync_lost';
  syncStateReason: 'none' | 'network_interruption' | 'reconnect_window_expired';
  timerRemainingMs: number;
  turnOwnerId: string | null;
  warning: string | null;
}

export interface SyncUpdateEvent {
  eventType: SyncEventType;
  matchId: string;
  payload: Record<string, unknown>;
}

function createInitialState(matchId: string): SyncStateView {
  return {
    connectionState: 'connected',
    lastAppliedVersion: 0,
    matchId,
    requiredAction: 'none',
    syncState: 'in_sync',
    syncStateReason: 'none',
    timerRemainingMs: 0,
    turnOwnerId: null,
    warning: null
  };
}

/**
 * Create one live sync client reducer/store.
 */
export function createLiveSyncClient(matchId: string) {
  let state = createInitialState(matchId);
  const listeners = new Set<(nextState: SyncStateView) => void>();

  function emit() {
    for (const listener of listeners) {
      listener({ ...state });
    }
  }

  function update(nextState: SyncStateView) {
    state = nextState;
    emit();
    return { ...state };
  }

  return {
    applyEvent(event: SyncUpdateEvent) {
      if (event.matchId !== matchId) {
        return { ...state };
      }

      if (event.eventType === 'connection_state_changed') {
        return update({
          ...state,
          connectionState:
            (event.payload.connectionState as SyncStateView['connectionState']) ?? state.connectionState,
          requiredAction:
            (event.payload.requiredAction as SyncStateView['requiredAction']) ?? state.requiredAction,
          syncState: (event.payload.syncState as SyncStateView['syncState']) ?? state.syncState,
          syncStateReason:
            (event.payload.syncStateReason as SyncStateView['syncStateReason']) ?? state.syncStateReason,
          warning:
            event.payload.syncState === 'disconnected_sync_lost'
              ? 'Live synchronization was lost. Wait for reconnect or rejoin.'
              : state.warning
        });
      }

      const nextVersion =
        typeof event.payload.toVersion === 'number'
          ? event.payload.toVersion
          : typeof event.payload.stateVersion === 'number'
            ? event.payload.stateVersion
            : state.lastAppliedVersion;

      if (nextVersion <= state.lastAppliedVersion) {
        return update({
          ...state,
          warning: 'Stale synchronization update ignored.'
        });
      }

      return update({
        ...state,
        lastAppliedVersion: nextVersion,
        timerRemainingMs:
          typeof event.payload.timerRemainingMs === 'number'
            ? event.payload.timerRemainingMs
            : state.timerRemainingMs,
        turnOwnerId:
          typeof event.payload.turnOwnerId === 'string'
            ? event.payload.turnOwnerId
            : state.turnOwnerId,
        warning: null
      });
    },
    getState() {
      return { ...state };
    },
    resetWarning() {
      return update({
        ...state,
        warning: null
      });
    },
    subscribe(listener: (nextState: SyncStateView) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
