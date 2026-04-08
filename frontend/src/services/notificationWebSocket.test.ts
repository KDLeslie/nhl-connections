/* Purpose: Verify the shared notification WebSocket client filters events, reconnects, and swaps sockets by session. */
import { afterEach, describe, expect, it, vi } from 'vitest';

class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  listeners = new Map<string, Set<(event?: unknown) => void>>();
  readyState = FakeWebSocket.CONNECTING;
  url: string;
  close = vi.fn(() => {
    this.readyState = FakeWebSocket.CLOSED;
    this.emit('close');
  });

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  addEventListener(type: string, listener: (event?: unknown) => void) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  emit(type: string, event?: unknown) {
    if (type === 'open') {
      this.readyState = FakeWebSocket.OPEN;
    }

    if (type === 'close') {
      this.readyState = FakeWebSocket.CLOSED;
    }

    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  static reset() {
    FakeWebSocket.instances = [];
  }
}

describe('notificationWebSocket', () => {
  afterEach(() => {
    FakeWebSocket.reset();
    vi.resetModules();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('returns a noop client when no registered session is available', async () => {
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const anonymousClient = connectNotificationWebSocket({
      onEvent: vi.fn(),
      sessionContext: null
    });
    const guestClient = connectNotificationWebSocket({
      onEvent: vi.fn(),
      sessionContext: {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      }
    });

    anonymousClient.close();
    guestClient.close();

    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it('forwards valid events, tolerates malformed payloads, reconnects, and immediately opens reused sockets', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const onOpenThrow = vi.fn(() => {
      throw new Error('ignore open listener failure');
    });
    const onOpen = vi.fn();
    const onCloseThrow = vi.fn(() => {
      throw new Error('ignore close listener failure');
    });
    const onClose = vi.fn();
    const onErrorThrow = vi.fn(() => {
      throw new Error('ignore error listener failure');
    });
    const onError = vi.fn();
    const onEventThrow = vi.fn(() => {
      throw new Error('ignore event listener failure');
    });
    const onEvent = vi.fn();

    const clientA = connectNotificationWebSocket({
      onClose: onCloseThrow,
      onError: onErrorThrow,
      onEvent: onEventThrow,
      onOpen: onOpenThrow,
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });
    const clientB = connectNotificationWebSocket({
      onClose,
      onError,
      onEvent,
      onOpen,
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0].url).toContain('/ws/notifications?sessionId=session-1');
    expect(FakeWebSocket.instances[0].url.startsWith('ws://')).toBe(true);

    FakeWebSocket.instances[0].emit('message', {
      data: 'not-json'
    });
    FakeWebSocket.instances[0].emit('message', {
      data: 'null'
    });
    FakeWebSocket.instances[0].emit('message', {
      data: JSON.stringify({
        payload: {
          some: 'value'
        },
        publishedAt: '2026-04-06T20:00:00.000Z'
      })
    });
    FakeWebSocket.instances[0].emit('message', {
      data: JSON.stringify({
        eventType: 'notification.friend_request.received',
        payload: null,
        publishedAt: '2026-04-06T20:00:00.500Z'
      })
    });

    FakeWebSocket.instances[0].emit('open');
    expect(onOpenThrow).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);

    FakeWebSocket.instances[0].emit('message', {
      data: JSON.stringify({
        eventType: 'notification.friend_request.received',
        payload: {
          requesterUserId: 'friend-1'
        },
        publishedAt: '2026-04-06T20:00:01.000Z'
      })
    });

    expect(onEventThrow).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({
      eventType: 'notification.friend_request.received',
      payload: {
        requesterUserId: 'friend-1'
      },
      publishedAt: '2026-04-06T20:00:01.000Z'
    });

    FakeWebSocket.instances[0].emit('error');
    expect(onErrorThrow).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);

    FakeWebSocket.instances[0].emit('close');
    expect(onCloseThrow).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(250);
    expect(FakeWebSocket.instances).toHaveLength(2);

    FakeWebSocket.instances[1].emit('open');

    const immediateOnOpen = vi.fn();
    const clientC = connectNotificationWebSocket({
      onEvent: vi.fn(),
      onOpen: immediateOnOpen,
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(immediateOnOpen).toHaveBeenCalledTimes(1);

    const immediateOnOpenThrow = vi.fn(() => {
      throw new Error('ignore immediate open failure');
    });
    let thrownError: unknown = null;
    let clientD: { close: () => void } | null = null;
    try {
      clientD = connectNotificationWebSocket({
        onEvent: vi.fn(),
        onOpen: immediateOnOpenThrow,
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      });
    } catch (error) {
      thrownError = error;
    }
    expect(thrownError).toBeNull();
    expect(immediateOnOpenThrow).toHaveBeenCalledTimes(1);
    expect(clientD).not.toBeNull();
    if (!clientD) {
      throw new Error('Expected notification websocket client to be created.');
    }

    clientA.close();
    clientB.close();
    clientC.close();
    clientD.close();

    expect(FakeWebSocket.instances[1].close).toHaveBeenCalledTimes(1);
  });

  it('uses secure websocket URLs and replaces the shared socket when the registered session changes', async () => {
    vi.stubGlobal(
      'window',
      {
        clearTimeout: globalThis.clearTimeout,
        location: {
          origin: 'https://secure.example.test'
        },
        setTimeout: globalThis.setTimeout
      } as unknown as Window & typeof globalThis
    );
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const firstOnClose = vi.fn();
    const firstOnError = vi.fn();
    const firstClient = connectNotificationWebSocket({
      onClose: firstOnClose,
      onError: firstOnError,
      onEvent: vi.fn(),
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-secure-1'
      }
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0].url).toBe(
      'wss://secure.example.test/ws/notifications?sessionId=session-secure-1'
    );

    FakeWebSocket.instances[0].emit('open');

    const secondClient = connectNotificationWebSocket({
      onEvent: vi.fn(),
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-secure-2'
      }
    });

    expect(FakeWebSocket.instances[0].close).toHaveBeenCalledTimes(1);
    expect(FakeWebSocket.instances).toHaveLength(2);
    expect(FakeWebSocket.instances[1].url).toBe(
      'wss://secure.example.test/ws/notifications?sessionId=session-secure-2'
    );

    FakeWebSocket.instances[0].emit('error');
    FakeWebSocket.instances[0].emit('close');
    expect(firstOnError).not.toHaveBeenCalled();
    expect(firstOnClose).not.toHaveBeenCalled();

    secondClient.close();
    firstClient.close();
  });

  it('ignores stale socket open and message events after the shared socket is replaced and clears pending reconnect timers', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const firstOnEvent = vi.fn();
    const firstOnOpen = vi.fn();
    const secondOnEvent = vi.fn();
    const secondOnOpen = vi.fn();

    const firstClient = connectNotificationWebSocket({
      onEvent: firstOnEvent,
      onOpen: firstOnOpen,
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    const staleSocket = FakeWebSocket.instances[0];
    staleSocket.emit('close');

    const secondClient = connectNotificationWebSocket({
      onEvent: secondOnEvent,
      onOpen: secondOnOpen,
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-2'
      }
    });

    expect(FakeWebSocket.instances).toHaveLength(2);
    const activeSocket = FakeWebSocket.instances[1];

    staleSocket.emit('open');
    staleSocket.emit('message', {
      data: JSON.stringify({
        eventType: 'notification.friend_request.received',
        payload: {
          requesterUserId: 'stale-friend'
        },
        publishedAt: '2026-04-06T20:00:01.000Z'
      })
    });

    expect(firstOnOpen).not.toHaveBeenCalled();
    expect(secondOnOpen).not.toHaveBeenCalled();
    expect(firstOnEvent).not.toHaveBeenCalled();
    expect(secondOnEvent).not.toHaveBeenCalled();

    activeSocket.emit('open');
    expect(secondOnOpen).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(250);
    expect(FakeWebSocket.instances).toHaveLength(2);

    secondClient.close();
    firstClient.close();
  });

  it('does not reconnect when the retry timer fires after all subscribers have already closed', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const client = connectNotificationWebSocket({
      onEvent: vi.fn(),
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(FakeWebSocket.instances).toHaveLength(1);

    FakeWebSocket.instances[0].emit('close');
    client.close();

    await vi.advanceTimersByTimeAsync(250);

    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('maps localhost:5173 origins to the backend websocket host on port 3100', async () => {
    vi.stubGlobal(
      'window',
      {
        clearTimeout: globalThis.clearTimeout,
        location: {
          origin: 'http://localhost:5173'
        },
        setTimeout: globalThis.setTimeout
      } as unknown as Window & typeof globalThis
    );
    vi.stubGlobal('WebSocket', FakeWebSocket as unknown as typeof WebSocket);

    const { connectNotificationWebSocket } = await import('./notificationWebSocket');

    const client = connectNotificationWebSocket({
      onEvent: vi.fn(),
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-local-dev'
      }
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0].url).toBe(
      'ws://localhost:3100/ws/notifications?sessionId=session-local-dev'
    );

    client.close();
  });
});
