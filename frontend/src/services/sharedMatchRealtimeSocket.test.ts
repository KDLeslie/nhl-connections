/* Purpose: Verify the shared match websocket transport reconnects automatically and preserves logical subscribers. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectSharedMatchRealtimeSocket } from './sharedMatchRealtimeSocket';

class FakeWebSocket {
  listeners = new Map<string, Set<(event?: unknown) => void>>();
  readyState: number = WebSocket.CONNECTING;
  url: string;

  constructor(url: string) {
    this.url = url;
  }

  addEventListener(type: string, listener: (event?: unknown) => void) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: (event?: unknown) => void) {
    const listeners = this.listeners.get(type);
    if (!listeners) {
      return;
    }

    listeners.delete(listener);
    if (listeners.size === 0) {
      this.listeners.delete(type);
    }
  }

  emit(type: string, event?: unknown) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  open() {
    this.readyState = WebSocket.OPEN;
    this.emit('open');
  }

  close() {
    this.readyState = WebSocket.CLOSED;
    this.emit('close');
  }
}

describe('sharedMatchRealtimeSocket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reconnects automatically after an unexpected close and continues delivering messages', () => {
    const createdSockets: FakeWebSocket[] = [];
    const onClose = vi.fn();
    const onMessage = vi.fn();
    const onOpen = vi.fn();

    const client = connectSharedMatchRealtimeSocket({
      matchId: 'match-reconnect',
      onClose,
      onMessage,
      onOpen,
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      webSocketFactory(url) {
        const socket = new FakeWebSocket(url);
        createdSockets.push(socket);
        return socket as unknown as WebSocket;
      }
    });

    expect(createdSockets).toHaveLength(1);

    createdSockets[0].open();
    expect(onOpen).toHaveBeenCalledTimes(1);

    createdSockets[0].close();
    expect(onClose).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(250);
    expect(createdSockets).toHaveLength(2);

    createdSockets[1].open();
    createdSockets[1].emit('message', {
      data: JSON.stringify({
        eventType: 'match.turn.state',
        payload: {
          currentParticipantId: 'participant-2',
          matchId: 'match-reconnect'
        }
      })
    });

    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onMessage).toHaveBeenCalledWith(
      JSON.stringify({
        eventType: 'match.turn.state',
        payload: {
          currentParticipantId: 'participant-2',
          matchId: 'match-reconnect'
        }
      })
    );

    client.close();
  });
});
