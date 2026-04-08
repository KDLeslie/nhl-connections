/* Purpose: Verify ranked matchmaking WebSocket client URL/session wiring and event forwarding. */
import { describe, expect, it, vi } from 'vitest';
import { connectRankedMatchmakingWebSocket } from './rankedMatchmakingWebSocket';

class FakeWebSocket {
  listeners = new Map<string, Set<(event?: unknown) => void>>();
  url: string;
  close = vi.fn(() => {
    this.emit('close');
  });

  constructor(url: string) {
    this.url = url;
  }

  addEventListener(type: string, listener: (event?: unknown) => void) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  emit(type: string, event?: unknown) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

describe('rankedMatchmakingWebSocket', () => {
  it('connects with session query parameters and forwards events', () => {
    const createdSockets: FakeWebSocket[] = [];
    const onEvent = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const onError = vi.fn();

    const client = connectRankedMatchmakingWebSocket({
      onClose,
      onError,
      onEvent,
      onOpen,
      sessionId: 'session-123',
      webSocketFactory(url) {
        const socket = new FakeWebSocket(url) as unknown as WebSocket;
        createdSockets.push(socket as unknown as FakeWebSocket);
        return socket;
      }
    });

    expect(createdSockets[0].url).toContain('/ws/matchmaking/ranked/events');
    expect(createdSockets[0].url).toContain('sessionId=session-123');

    createdSockets[0].emit('open');
    createdSockets[0].emit('message', {
      data: JSON.stringify({
        eventType: 'ranked_queue_searching',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_SEARCHING',
          occurredAt: '2026-03-25T18:00:01.000Z',
          requestId: 'request-1',
          waitProgressSeconds: 5
        },
        requestId: 'request-1'
      })
    });
    createdSockets[0].emit('message', {
      data: 'not-json'
    });
    createdSockets[0].emit('error');

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'ranked_queue_searching'
      })
    );
    expect(onError).toHaveBeenCalledTimes(2);

    client.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the default WebSocket factory and secure protocol on https pages', () => {
    const createdSockets: FakeWebSocket[] = [];
    const originalWindow = window;
    const originalWebSocket = globalThis.WebSocket;

    class GlobalFakeWebSocket extends FakeWebSocket {
      constructor(url: string) {
        super(url);
        createdSockets.push(this);
      }
    }

    vi.stubGlobal(
      'window',
      {
        location: {
          host: 'secure-queue.example.test',
          protocol: 'https:'
        }
      } as unknown as Window & typeof globalThis
    );
    vi.stubGlobal('WebSocket', GlobalFakeWebSocket as unknown as typeof WebSocket);

    try {
      const onClose = vi.fn();
      const onError = vi.fn();
      const onEvent = vi.fn();
      const onOpen = vi.fn();
      const client = connectRankedMatchmakingWebSocket({
        onClose,
        onError,
        onEvent,
        onOpen,
        sessionId: 'session-default-factory'
      });

      expect(createdSockets).toHaveLength(1);
      expect(
        createdSockets[0].url.startsWith('wss://secure-queue.example.test/ws/matchmaking/ranked/events')
      ).toBe(true);

      createdSockets[0].emit('error');
      expect(onError).toHaveBeenCalledTimes(1);

      client.close();
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      vi.stubGlobal('window', originalWindow);
      vi.stubGlobal('WebSocket', originalWebSocket);
    }
  });

  it('maps localhost:5173 to backend port 3100 for local development', () => {
    const originalWindow = window;

    vi.stubGlobal(
      'window',
      {
        location: {
          host: 'localhost:5173',
          hostname: 'localhost',
          port: '5173',
          protocol: 'http:'
        }
      } as unknown as Window & typeof globalThis
    );

    try {
      let socketUrl = '';
      connectRankedMatchmakingWebSocket({
        onEvent: vi.fn(),
        sessionId: 'session-local-queue',
        webSocketFactory(url) {
          socketUrl = url;
          return new FakeWebSocket(url) as unknown as WebSocket;
        }
      });

      expect(socketUrl.startsWith('ws://localhost:3100/ws/matchmaking/ranked/events')).toBe(true);
      expect(socketUrl).toContain('sessionId=session-local-queue');
    } finally {
      vi.stubGlobal('window', originalWindow);
    }
  });
});
