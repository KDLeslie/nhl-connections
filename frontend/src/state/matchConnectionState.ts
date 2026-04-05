/* Purpose: Track UC-46 opponent connection-status events on the client. */

export type ConnectionStatusEventType = 'opponent_disconnected' | 'opponent_reconnected';

export interface ConnectionStatusEventPayload {
  eventType: ConnectionStatusEventType;
  matchId: string;
  occurredAt: string;
  statusText: string;
  subjectParticipantId: string;
}

export interface MatchConnectionState {
  lastEventAt: string | null;
  opponentId: string | null;
  statusText: string | null;
  statusType: ConnectionStatusEventType | null;
}

export function createInitialMatchConnectionState(): MatchConnectionState {
  return {
    lastEventAt: null,
    opponentId: null,
    statusText: null,
    statusType: null
  };
}

export function createMatchConnectionStateStore() {
  let state = createInitialMatchConnectionState();
  const listeners = new Set<(nextState: MatchConnectionState) => void>();

  function setState(nextState: MatchConnectionState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    applyEvent(payload: ConnectionStatusEventPayload) {
      if (
        payload.eventType !== 'opponent_disconnected' &&
        payload.eventType !== 'opponent_reconnected'
      ) {
        return state;
      }

      const next = {
        lastEventAt: payload.occurredAt,
        opponentId: payload.subjectParticipantId,
        statusText: payload.statusText,
        statusType: payload.eventType
      };
      setState(next);
      return next;
    },
    getState() {
      return state;
    },
    reset() {
      setState(createInitialMatchConnectionState());
    },
    subscribe(listener: (nextState: MatchConnectionState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
