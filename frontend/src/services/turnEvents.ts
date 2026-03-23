/* Purpose: Normalize UC-07 realtime event payloads and map them into compact frontend view-model updates. */

export type TurnRealtimeEvent =
  | {
      eventType: 'match.turn.guess.accepted';
      payload: {
        attemptId: string;
        matchId: string;
        nextPlayerId: string | null;
        serverTimestamp: string;
        turnId: string;
      };
    }
  | {
      eventType: 'match.turn.guess.rejected';
      payload: {
        attemptId: string;
        displayMode: 'compact' | 'full_screen';
        matchId: string;
        reason: string;
        serverTimestamp: string;
        turnId: string;
      };
    }
  | {
      eventType: 'match.turn.rate_limited';
      payload: {
        cooldownUntil: string;
        matchId: string;
        message: string;
        playerId: string;
        serverTimestamp: string;
        turnId: string;
      };
    }
  | {
      eventType: 'match.turn.timer.tick';
      payload: {
        matchId: string;
        remainingMs: number;
        serverTimestamp: string;
        turnId: string;
      };
    }
  | {
      eventType: 'match.turn.validation.pending';
      payload: {
        attemptId: string;
        matchId: string;
        serverTimestamp: string;
        turnId: string;
      };
    };

export interface TurnRealtimeUiState {
  cooldownUntil: string | null;
  isValidating: boolean;
  latestMessage: string | null;
  latestStatus: 'accepted' | 'pending' | 'rate_limited' | 'rejected' | null;
  remainingMs: number | null;
}

export const INITIAL_TURN_REALTIME_UI_STATE: TurnRealtimeUiState = Object.freeze({
  cooldownUntil: null,
  isValidating: false,
  latestMessage: null,
  latestStatus: null,
  remainingMs: null
});

export function applyTurnRealtimeEvent(
  currentState: TurnRealtimeUiState,
  event: TurnRealtimeEvent
): TurnRealtimeUiState {
  if (event.eventType === 'match.turn.validation.pending') {
    return {
      ...currentState,
      isValidating: true,
      latestMessage: 'Validating...',
      latestStatus: 'pending'
    };
  }

  if (event.eventType === 'match.turn.guess.accepted') {
    return {
      ...currentState,
      isValidating: false,
      latestMessage: 'Guess accepted.',
      latestStatus: 'accepted'
    };
  }

  if (event.eventType === 'match.turn.guess.rejected') {
    return {
      ...currentState,
      isValidating: false,
      latestMessage: event.payload.reason,
      latestStatus: 'rejected'
    };
  }

  if (event.eventType === 'match.turn.rate_limited') {
    return {
      ...currentState,
      cooldownUntil: event.payload.cooldownUntil,
      isValidating: false,
      latestMessage: event.payload.message,
      latestStatus: 'rate_limited'
    };
  }

  return {
    ...currentState,
    remainingMs: event.payload.remainingMs
  };
}
