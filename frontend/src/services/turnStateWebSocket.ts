/* Purpose: Open a real browser WebSocket connection for live match turn-state updates with session-aware query parameters. */
import type { MatchSessionContext } from './connectionValidationApi';
import { connectSharedMatchRealtimeSocket } from './sharedMatchRealtimeSocket';
import type { TurnStateRealtimeEvent } from './turnStateEvents';

export interface MatchTurnWebSocketClient {
  close: () => void;
}

function isTurnStateRealtimeEvent(input: unknown): input is TurnStateRealtimeEvent {
  if (!input || typeof input !== 'object') {
    return false;
  }

  const candidate = input as {
    eventType?: unknown;
    payload?: unknown;
  };
  if (typeof candidate.eventType !== 'string') {
    return false;
  }

  if (!candidate.eventType.startsWith('match.turn.')) {
    return false;
  }

  if (!candidate.payload || typeof candidate.payload !== 'object') {
    return false;
  }

  const payload = candidate.payload as {
    matchId?: unknown;
  };
  return typeof payload.matchId === 'string' && payload.matchId.length > 0;
}

/**
 * Connect one browser WebSocket and fan out typed turn-state realtime events.
 */
export function connectTurnStateWebSocket({
  matchId,
  onClose,
  onError,
  onEvent,
  onOpen,
  sessionContext,
  webSocketFactory = (url: string) => new WebSocket(url)
}: {
  matchId: string;
  onClose?: () => void;
  onError?: () => void;
  onEvent: (event: TurnStateRealtimeEvent) => void;
  onOpen?: () => void;
  sessionContext: MatchSessionContext;
  webSocketFactory?: (url: string) => WebSocket;
}): MatchTurnWebSocketClient {
  const sharedConnection = connectSharedMatchRealtimeSocket({
    matchId,
    onClose,
    onError,
    onMessage(message) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(message);
      } catch {
        return;
      }

      if (!isTurnStateRealtimeEvent(parsed)) {
        return;
      }

      onEvent(parsed);
    },
    onOpen,
    sessionContext,
    webSocketFactory
  });

  return {
    close() {
      sharedConnection.close();
    }
  };
}
