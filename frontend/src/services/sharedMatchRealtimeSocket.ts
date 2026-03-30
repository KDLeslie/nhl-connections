/* Purpose: Reuse one match websocket transport across gameplay surfaces that subscribe to realtime match events. */
import type { MatchSessionContext } from './connectionValidationApi';

type Listener = () => void;
type MessageListener = (message: string) => void;

interface SharedSocketEntry {
  errorListeners: Set<Listener>;
  messageListeners: Set<MessageListener>;
  openListeners: Set<Listener>;
  refCount: number;
  socket: WebSocket;
  url: string;
}

const sharedSocketEntries = new Map<string, SharedSocketEntry>();

function notify(listeners: Set<Listener>) {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Listener errors should not break sibling subscriptions.
    }
  }
}

function notifyMessage(listeners: Set<MessageListener>, message: string) {
  for (const listener of listeners) {
    try {
      listener(message);
    } catch {
      // Listener errors should not break sibling subscriptions.
    }
  }
}

function getOrCreateEntry({
  url,
  webSocketFactory
}: {
  url: string;
  webSocketFactory: (url: string) => WebSocket;
}) {
  const existing = sharedSocketEntries.get(url);
  if (existing) {
    return existing;
  }

  const socket = webSocketFactory(url);
  const entry: SharedSocketEntry = {
    errorListeners: new Set(),
    messageListeners: new Set(),
    openListeners: new Set(),
    refCount: 0,
    socket,
    url
  };
  sharedSocketEntries.set(url, entry);

  socket.addEventListener('open', () => {
    notify(entry.openListeners);
  });
  socket.addEventListener('message', (event) => {
    notifyMessage(entry.messageListeners, String(event.data));
  });
  socket.addEventListener('error', () => {
    notify(entry.errorListeners);
  });
  socket.addEventListener('close', () => {
    sharedSocketEntries.delete(url);
  });

  return entry;
}

export interface SharedMatchRealtimeSocketClient {
  close: () => void;
}

/**
 * Build one authenticated websocket URL for realtime match subscriptions.
 */
export function buildMatchRealtimeWebSocketUrl(matchId: string, sessionContext: MatchSessionContext) {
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

/**
 * Connect one logical subscriber to a shared physical match websocket.
 */
export function connectSharedMatchRealtimeSocket({
  matchId,
  onClose,
  onError,
  onMessage,
  onOpen,
  sessionContext,
  webSocketFactory = (url: string) => new WebSocket(url)
}: {
  matchId: string;
  onClose?: () => void;
  onError?: () => void;
  onMessage: (message: string) => void;
  onOpen?: () => void;
  sessionContext: MatchSessionContext;
  webSocketFactory?: (url: string) => WebSocket;
}): SharedMatchRealtimeSocketClient {
  const url = buildMatchRealtimeWebSocketUrl(matchId, sessionContext);
  const entry = getOrCreateEntry({
    url,
    webSocketFactory
  });

  let closed = false;
  entry.refCount += 1;
  entry.messageListeners.add(onMessage);
  if (onOpen) {
    entry.openListeners.add(onOpen);
  }
  if (onError) {
    entry.errorListeners.add(onError);
  }

  const onSocketClose = () => {
    onClose?.();
  };
  entry.socket.addEventListener('close', onSocketClose);

  if (entry.socket.readyState === WebSocket.OPEN) {
    onOpen?.();
  }

  return {
    close() {
      if (closed) {
        return;
      }

      closed = true;
      entry.messageListeners.delete(onMessage);
      if (onOpen) {
        entry.openListeners.delete(onOpen);
      }
      if (onError) {
        entry.errorListeners.delete(onError);
      }
      entry.socket.removeEventListener('close', onSocketClose);

      entry.refCount = Math.max(0, entry.refCount - 1);
      if (entry.refCount === 0 && entry.socket.readyState !== WebSocket.CLOSED) {
        sharedSocketEntries.delete(entry.url);
        entry.socket.close();
      }
    }
  };
}
