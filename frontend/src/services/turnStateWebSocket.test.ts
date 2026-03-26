/* Purpose: Verify the real turn-state WebSocket client builds session-aware URLs and forwards socket lifecycle events. */
import { describe, expect, it, vi } from 'vitest';
import { connectTurnStateWebSocket } from './turnStateWebSocket';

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

describe('turnStateWebSocket', () => {
  it('connects with registered-session query parameters and forwards message events', () => {
    const createdSockets: FakeWebSocket[] = [];
    const onEvent = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const onError = vi.fn();

    const client = connectTurnStateWebSocket({
      matchId: 'match-1',
      onClose,
      onError,
      onEvent,
      onOpen,
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-123'
      },
      webSocketFactory(url) {
        const socket = new FakeWebSocket(url) as unknown as WebSocket;
        createdSockets.push(socket as unknown as FakeWebSocket);
        return socket;
      }
    });

    expect(createdSockets[0].url).toContain('/ws/matches/match-1/turn-state');
    expect(createdSockets[0].url).toContain('participantId=participant-1');
    expect(createdSockets[0].url).toContain('sessionId=session-123');

    createdSockets[0].emit('open');
    createdSockets[0].emit('message', {
      data: JSON.stringify({
        eventType: 'match.turn.state',
        payload: {
          activePlayerId: '8477934',
          activePlayerName: 'Leon Draisaitl',
          currentParticipantId: 'participant-2',
          matchId: 'match-1',
          remainingMs: 18000,
          serverTimestamp: '2026-03-25T18:00:01.000Z',
          turnId: 'turn-2'
        }
      })
    });
    createdSockets[0].emit('error');

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'match.turn.state'
      })
    );
    expect(onError).toHaveBeenCalledTimes(1);

    client.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('connects with guest-session query parameters', () => {
    let socketUrl = '';

    connectTurnStateWebSocket({
      matchId: 'match-guest',
      onEvent: vi.fn(),
      sessionContext: {
        guestSessionId: 'guest-456',
        participantId: 'participant-guest',
        playerType: 'guest_user'
      },
      webSocketFactory(url) {
        socketUrl = url;
        return new FakeWebSocket(url) as unknown as WebSocket;
      }
    });

    expect(socketUrl).toContain('guestSessionId=guest-456');
    expect(socketUrl).toContain('playerRole=guest_user');
  });

  it('uses wss URLs when the page protocol is https', () => {
    const originalWindow = window;
    vi.stubGlobal(
      'window',
      {
        location: {
          host: 'secure.example.test',
          protocol: 'https:'
        }
      } as unknown as Window & typeof globalThis
    );

    try {
      let socketUrl = '';
      connectTurnStateWebSocket({
        matchId: 'match-secure',
        onEvent: vi.fn(),
        sessionContext: {
          participantId: 'participant-secure',
          playerType: 'registered_user',
          sessionId: 'session-secure'
        },
        webSocketFactory(url) {
          socketUrl = url;
          return new FakeWebSocket(url) as unknown as WebSocket;
        }
      });

      expect(socketUrl.startsWith('wss://secure.example.test/ws/matches/match-secure/turn-state')).toBe(true);
    } finally {
      vi.stubGlobal('window', originalWindow);
    }
  });
});
