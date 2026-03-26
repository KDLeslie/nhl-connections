/* Purpose: Apply UC-08 turn-state realtime events to the frontend turn-indicator view state. */
import type { TurnIndicatorState } from '../types/turnIndicator';

export type TurnStateRealtimeEvent =
  | {
      eventType: 'match.turn.state';
      payload: {
        activePlayerId: string;
        activePlayerName: string;
        currentParticipantId: string;
        matchId: string;
        remainingMs: number;
        serverTimestamp: string;
        turnId: string;
      };
    }
  | {
      eventType: 'match.turn.desync';
      payload: {
        matchId: string;
        participantId: string;
        resyncRequestedAt: string;
      };
    }
  | {
      eventType: 'match.turn.resync.failed';
      payload: {
        errorMessage: string;
        matchId: string;
        participantId: string;
        serverTimestamp: string;
      };
    }
  | {
      eventType: 'match.turn.pause';
      payload: {
        activePlayerId: string;
        matchId: string;
        serverTimestamp: string;
        statusMessage: string;
        turnId: string;
      };
    };

/**
 * Apply one realtime event to the current indicator state.
 */
export function applyTurnStateRealtimeEvent(
  currentState: TurnIndicatorState,
  event: TurnStateRealtimeEvent
): TurnIndicatorState {
  if (event.eventType === 'match.turn.state') {
    return {
      ...currentState,
      activePlayerId: event.payload.activePlayerId,
      activePlayerName: event.payload.activePlayerName,
      errorMessage: null,
      isPaused: false,
      remainingMs: event.payload.remainingMs,
      resyncState: 'idle',
      serverTimestamp: event.payload.serverTimestamp,
      statusMessage: null,
      turnId: event.payload.turnId
    };
  }

  if (event.eventType === 'match.turn.desync') {
    return {
      ...currentState,
      resyncState: 'resyncing',
      statusMessage: 'Resyncing turn state...'
    };
  }

  if (event.eventType === 'match.turn.resync.failed') {
    return {
      ...currentState,
      errorMessage: event.payload.errorMessage,
      resyncState: 'failed',
      statusMessage: event.payload.errorMessage
    };
  }

  return {
    ...currentState,
    activePlayerId: event.payload.activePlayerId,
    isPaused: true,
    serverTimestamp: event.payload.serverTimestamp,
    statusMessage: event.payload.statusMessage,
    turnId: event.payload.turnId
  };
}
