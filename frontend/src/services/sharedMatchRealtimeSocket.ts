/* Purpose: Reuse one match websocket transport across gameplay surfaces that subscribe to realtime match events. */
import type { MatchSessionContext } from './connectionValidationApi';

type Listener = () => void;
type MessageListener = (message: string) => void;

interface SharedSocketEntry {
  closeListeners: Set<Listener>;
  errorListeners: Set<Listener>;
  messageListeners: Set<MessageListener>;
  openListeners: Set<Listener>;
  refCount: number;
  reconnectAttemptCount: number;
  reconnectTimerId: number | null;
  socket: WebSocket;
  webSocketFactory: (url: string) => WebSocket;
  url: string;
}

const sharedSocketEntries = new Map<string, SharedSocketEntry>();
const RECONNECT_DELAY_SEQUENCE_MS = [250, 500, 1000, 2000, 5000];

function resolveWebSocketOrigin() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const isLocalFrontendDev =
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    window.location.port === '5173';

  if (isLocalFrontendDev) {
    return `${protocol}//${window.location.hostname}:3100`;
  }

  return `${protocol}//${window.location.host}`;
}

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

function clearReconnectTimer(entry: SharedSocketEntry) {
  if (entry.reconnectTimerId === null) {
    return;
  }

  window.clearTimeout(entry.reconnectTimerId);
  entry.reconnectTimerId = null;
}

function scheduleReconnect(entry: SharedSocketEntry) {
  if (entry.refCount === 0 || entry.reconnectTimerId !== null) {
    return;
  }

  const delayMs =
    RECONNECT_DELAY_SEQUENCE_MS[
      Math.min(entry.reconnectAttemptCount, RECONNECT_DELAY_SEQUENCE_MS.length - 1)
    ];
  entry.reconnectAttemptCount += 1;
  entry.reconnectTimerId = window.setTimeout(() => {
    entry.reconnectTimerId = null;
    if (entry.refCount === 0) {
      sharedSocketEntries.delete(entry.url);
      return;
    }

    attachSocket(entry, entry.webSocketFactory(entry.url));
  }, delayMs);
}

function attachSocket(entry: SharedSocketEntry, socket: WebSocket) {
  entry.socket = socket;

  socket.addEventListener('open', () => {
    if (entry.socket !== socket) {
      return;
    }

    entry.reconnectAttemptCount = 0;
    clearReconnectTimer(entry);
    notify(entry.openListeners);
  });
  socket.addEventListener('message', (event) => {
    if (entry.socket !== socket) {
      return;
    }

    notifyMessage(entry.messageListeners, String(event.data));
  });
  socket.addEventListener('error', () => {
    if (entry.socket !== socket) {
      return;
    }

    notify(entry.errorListeners);
  });
  socket.addEventListener('close', () => {
    if (entry.socket !== socket) {
      return;
    }

    notify(entry.closeListeners);
    if (entry.refCount === 0) {
      clearReconnectTimer(entry);
      sharedSocketEntries.delete(entry.url);
      return;
    }

    scheduleReconnect(entry);
  });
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
    closeListeners: new Set(),
    errorListeners: new Set(),
    messageListeners: new Set(),
    openListeners: new Set(),
    refCount: 0,
    reconnectAttemptCount: 0,
    reconnectTimerId: null,
    socket,
    webSocketFactory,
    url
  };
  sharedSocketEntries.set(url, entry);
  attachSocket(entry, socket);

  return entry;
}

export interface SharedMatchRealtimeSocketClient {
  close: () => void;
}

/**
 * Build one authenticated websocket URL for realtime match subscriptions.
 */
export function buildMatchRealtimeWebSocketUrl(matchId: string, sessionContext: MatchSessionContext) {
  const url = new URL(
    `/ws/matches/${encodeURIComponent(matchId)}/turn-state`,
    resolveWebSocketOrigin()
  );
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
  entry.closeListeners.add(onSocketClose);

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
      entry.closeListeners.delete(onSocketClose);

      entry.refCount = Math.max(0, entry.refCount - 1);
      if (entry.refCount === 0) {
        clearReconnectTimer(entry);
        sharedSocketEntries.delete(entry.url);
        if (entry.socket.readyState !== WebSocket.CLOSED) {
          entry.socket.close();
        }
      }
    }
  };
}
