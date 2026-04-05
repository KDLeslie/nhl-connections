/* Purpose: Verify UC-46 match connection state store updates on events. */
import { describe, expect, it } from 'vitest';
import {
  type ConnectionStatusEventPayload,
  createInitialMatchConnectionState,
  createMatchConnectionStateStore
} from './matchConnectionState';

describe('matchConnectionState', () => {
  it('creates an empty initial state', () => {
    expect(createInitialMatchConnectionState()).toEqual({
      lastEventAt: null,
      opponentId: null,
      statusText: null,
      statusType: null
    });
  });

  it('applies disconnect/reconnect events and ignores unknown events', () => {
    const store = createMatchConnectionStateStore();
    const disconnected = store.applyEvent({
      eventType: 'opponent_disconnected',
      matchId: 'match-1',
      occurredAt: '2026-04-01T12:00:00.000Z',
      statusText: 'Opponent disconnected.',
      subjectParticipantId: 'opponent-1'
    });
    expect(disconnected.statusType).toBe('opponent_disconnected');

    const reconnected = store.applyEvent({
      eventType: 'opponent_reconnected',
      matchId: 'match-1',
      occurredAt: '2026-04-01T12:05:00.000Z',
      statusText: 'Opponent reconnected.',
      subjectParticipantId: 'opponent-1'
    });
    expect(reconnected.statusType).toBe('opponent_reconnected');

    const ignored = store.applyEvent({
      eventType: 'unknown',
      matchId: 'match-1',
      occurredAt: '2026-04-01T12:06:00.000Z',
      statusText: 'ignored',
      subjectParticipantId: 'opponent-1'
    } as unknown as ConnectionStatusEventPayload);
    expect(ignored.statusType).toBe('opponent_reconnected');

    store.reset();
    expect(store.getState().statusType).toBeNull();

    let observed = null as string | null;
    const unsubscribe = store.subscribe((next) => {
      observed = next.statusType;
    });
    store.applyEvent({
      eventType: 'opponent_disconnected',
      matchId: 'match-1',
      occurredAt: '2026-04-01T12:10:00.000Z',
      statusText: 'Opponent disconnected.',
      subjectParticipantId: 'opponent-1'
    });
    expect(observed).toBe('opponent_disconnected');
    unsubscribe();
  });
});
