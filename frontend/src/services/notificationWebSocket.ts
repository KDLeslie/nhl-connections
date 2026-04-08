/* Purpose: Open a real browser WebSocket connection for live app-level notifications with automatic reconnection. */
import type { ProfileSessionContext } from './profileApiClient';

export interface AppNotificationRealtimeEvent {
  eventType: string;
  payload: Record<string, unknown>;
  publishedAt: string;
}

export interface NotificationWebSocketClient {
  close: () => void;
}

function buildWebSocketUrl(baseUrl: string, sessionId: string): string {
  const wsProtocol = baseUrl.startsWith('https') ? 'wss' : 'ws';
  const parsedUrl = new URL(baseUrl);
  const isLocalFrontendDev =
    (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') &&
    parsedUrl.port === '5173';
  const host = isLocalFrontendDev
    ? `${parsedUrl.hostname}:3100`
    : parsedUrl.host;

  return `${wsProtocol}://${host}/ws/notifications?sessionId=${encodeURIComponent(sessionId)}`;
}

const RECONNECT_DELAY_SEQUENCE_MS = [250, 500, 1000, 2000, 5000];
let globalNotificationSocket: WebSocket | null = null;
const globalMessageListeners: Set<(event: AppNotificationRealtimeEvent) => void> = new Set();
const globalCloseListeners: Set<() => void> = new Set();
const globalErrorListeners: Set<() => void> = new Set();
const globalOpenListeners: Set<() => void> = new Set();
let reconnectTimerId: number | null = null;
let reconnectAttemptCount = 0;
let refCount = 0;
let globalSocketUrl: string | null = null;

function scheduleReconnect(url: string) {
  if (refCount === 0 || reconnectTimerId !== null) {
    return;
  }

  const delayMs =
    RECONNECT_DELAY_SEQUENCE_MS[
      Math.min(reconnectAttemptCount, RECONNECT_DELAY_SEQUENCE_MS.length - 1)
    ];
  reconnectAttemptCount += 1;
  reconnectTimerId = window.setTimeout(() => {
    reconnectTimerId = null;
    if (refCount === 0) {
      return;
    }

    attachSocket(url);
  }, delayMs);
}

function clearReconnectTimer() {
  if (reconnectTimerId === null) {
    return;
  }

  window.clearTimeout(reconnectTimerId);
  reconnectTimerId = null;
}

function attachSocket(url: string) {
  const socket = new WebSocket(url);

  socket.addEventListener('open', () => {
    if (globalNotificationSocket !== socket) {
      return;
    }

    reconnectAttemptCount = 0;
    clearReconnectTimer();
    for (const listener of globalOpenListeners) {
      try {
        listener();
      } catch {
        // Listener errors should not break others
      }
    }
  });

  socket.addEventListener('message', (event) => {
    if (globalNotificationSocket !== socket) {
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(String(event.data));
    } catch {
      return;
    }

    if (!parsed || typeof parsed !== 'object') {
      return;
    }

    const notification = parsed as AppNotificationRealtimeEvent;
    if (typeof notification.eventType !== 'string' || !notification.payload) {
      return;
    }

    for (const listener of globalMessageListeners) {
      try {
        listener(notification);
      } catch {
        // Listener errors should not break others
      }
    }
  });

  socket.addEventListener('error', () => {
    if (globalNotificationSocket !== socket) {
      return;
    }

    for (const listener of globalErrorListeners) {
      try {
        listener();
      } catch {
        // Listener errors should not break others
      }
    }
  });

  socket.addEventListener('close', () => {
    if (globalNotificationSocket !== socket) {
      return;
    }

    for (const listener of globalCloseListeners) {
      try {
        listener();
      } catch {
        // Listener errors should not break others
      }
    }

    if (refCount === 0) {
      clearReconnectTimer();
      globalNotificationSocket = null;
      globalSocketUrl = null;
      return;
    }

    scheduleReconnect(url);
  });

  globalNotificationSocket = socket;
  globalSocketUrl = url;
}

/**
 * Connect to the notification WebSocket for real-time app-level events.
 * Uses a shared global connection that's reused across the application.
 */
export function connectNotificationWebSocket({
  onClose,
  onError,
  onEvent,
  onOpen,
  sessionContext
}: {
  onClose?: () => void;
  onError?: () => void;
  onEvent: (event: AppNotificationRealtimeEvent) => void;
  onOpen?: () => void;
  sessionContext: ProfileSessionContext | null;
}): NotificationWebSocketClient {
  if (!sessionContext || sessionContext.playerType !== 'registered_user') {
    return {
      close: () => {
        // No-op for non-registered sessions
      }
    };
  }

  const baseUrl = window.location.origin;
  const url = buildWebSocketUrl(baseUrl, sessionContext.sessionId);

  // Increment ref count
  refCount += 1;

  // Register listeners
  if (onEvent) {
    globalMessageListeners.add(onEvent);
  }
  if (onClose) {
    globalCloseListeners.add(onClose);
  }
  if (onError) {
    globalErrorListeners.add(onError);
  }
  if (onOpen) {
    globalOpenListeners.add(onOpen);
  }

  // Create or reuse socket
  if (!globalNotificationSocket || globalSocketUrl !== url) {
    globalMessageListeners.clear();
    globalCloseListeners.clear();
    globalErrorListeners.clear();
    globalOpenListeners.clear();

    if (globalNotificationSocket) {
      globalNotificationSocket.close();
    }

    // Re-add the listeners
    if (onEvent) {
      globalMessageListeners.add(onEvent);
    }
    if (onClose) {
      globalCloseListeners.add(onClose);
    }
    if (onError) {
      globalErrorListeners.add(onError);
    }
    if (onOpen) {
      globalOpenListeners.add(onOpen);
    }

    attachSocket(url);
  } else if (globalNotificationSocket.readyState === WebSocket.OPEN && onOpen) {
    // Socket already open, call onOpen immediately
    try {
      onOpen();
    } catch {
      // Listener errors should not break others
    }
  }

  return {
    close: () => {
      refCount -= 1;

      if (onEvent) {
        globalMessageListeners.delete(onEvent);
      }
      if (onClose) {
        globalCloseListeners.delete(onClose);
      }
      if (onError) {
        globalErrorListeners.delete(onError);
      }
      if (onOpen) {
        globalOpenListeners.delete(onOpen);
      }

      if (
        refCount === 0 &&
        globalNotificationSocket &&
        globalNotificationSocket.readyState === WebSocket.OPEN
      ) {
        globalNotificationSocket.close();
      }
    }
  };
}
