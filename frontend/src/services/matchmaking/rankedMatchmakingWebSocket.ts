/* Purpose: Open a browser WebSocket for ranked queue realtime events to reduce status polling. */
import type {
  RankedMatchmakingRealtimeEvent
} from './rankedMatchmakingApiClient';

function toWebSocketUrl(sessionId: string) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = new URL('/ws/matchmaking/ranked/events', `${protocol}//${window.location.host}`);
  url.searchParams.set('sessionId', sessionId);
  return url.toString();
}

export interface RankedMatchmakingWebSocketClient {
  close: () => void;
}

/**
 * Connect one ranked matchmaking realtime WebSocket.
 */
export function connectRankedMatchmakingWebSocket({
  onClose,
  onError,
  onEvent,
  onOpen,
  sessionId,
  webSocketFactory = (url: string) => new WebSocket(url)
}: {
  onClose?: () => void;
  onError?: () => void;
  onEvent: (event: RankedMatchmakingRealtimeEvent) => void;
  onOpen?: () => void;
  sessionId: string;
  webSocketFactory?: (url: string) => WebSocket;
}): RankedMatchmakingWebSocketClient {
  const socket = webSocketFactory(toWebSocketUrl(sessionId));

  socket.addEventListener('open', () => {
    onOpen?.();
  });
  socket.addEventListener('message', (event) => {
    try {
      const parsed = JSON.parse(String(event.data)) as RankedMatchmakingRealtimeEvent;
      onEvent(parsed);
    } catch {
      onError?.();
    }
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
