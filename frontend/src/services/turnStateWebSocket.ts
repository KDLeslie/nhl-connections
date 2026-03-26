/* Purpose: Open a real browser WebSocket connection for live match turn-state updates with session-aware query parameters. */
import type { MatchSessionContext } from './connectionValidationApi';
import type { TurnStateRealtimeEvent } from './turnStateEvents';

function toWebSocketUrl(matchId: string, sessionContext: MatchSessionContext) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = new URL(`/ws/matches/${encodeURIComponent(matchId)}/turn-state`, `${protocol}//${window.location.host}`);
  url.searchParams.set('participantId', sessionContext.participantId);

  if (sessionContext.playerType === 'registered_user') {
    url.searchParams.set('playerRole', 'registered_user');
    url.searchParams.set('sessionId', sessionContext.sessionId);
  } else {
    url.searchParams.set('guestSessionId', sessionContext.guestSessionId);
    url.searchParams.set('playerRole', 'guest_user');
  }

  return url.toString();
}

export interface MatchTurnWebSocketClient {
  close: () => void;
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
  const socket = webSocketFactory(toWebSocketUrl(matchId, sessionContext));

  socket.addEventListener('open', () => {
    onOpen?.();
  });
  socket.addEventListener('message', (event) => {
    const parsed = JSON.parse(String(event.data)) as TurnStateRealtimeEvent;
    onEvent(parsed);
  });
  socket.addEventListener('error', () => {
    onError?.();
  });
  socket.addEventListener('close', () => {
    onClose?.();
  });

  return {
    close() {
      socket.close();
    }
  };
}
