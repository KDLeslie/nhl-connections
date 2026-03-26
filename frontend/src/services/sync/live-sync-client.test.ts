/* Purpose: Verify the frontend UC-42 sync client applies newer updates, rejects stale updates, and tracks connection feedback. */
import { describe, expect, it, vi } from 'vitest';
import { createLiveSyncClient } from './live-sync-client';

describe('live sync client', () => {
  it('applies newer authoritative updates for the active match', () => {
    const client = createLiveSyncClient('match-1');
    client.applyEvent({
      eventType: 'turn_changed',
      matchId: 'match-1',
      payload: {
        timerRemainingMs: 15000,
        toVersion: 2,
        turnOwnerId: 'player-2'
      }
    });

    expect(client.getState()).toMatchObject({
      lastAppliedVersion: 2,
      timerRemainingMs: 15000,
      turnOwnerId: 'player-2',
      warning: null
    });
  });

  it('ignores updates for other matches and flags stale updates for the active match', () => {
    const client = createLiveSyncClient('match-1');
    client.applyEvent({
      eventType: 'turn_changed',
      matchId: 'match-2',
      payload: {
        toVersion: 2,
        turnOwnerId: 'player-other'
      }
    });
    expect(client.getState().lastAppliedVersion).toBe(0);

    client.applyEvent({
      eventType: 'turn_changed',
      matchId: 'match-1',
      payload: {
        toVersion: 1,
        turnOwnerId: 'player-1'
      }
    });
    client.applyEvent({
      eventType: 'timer_updated',
      matchId: 'match-1',
      payload: {
        timerRemainingMs: 11000,
        toVersion: 1
      }
    });

    expect(client.getState().warning).toMatch(/stale synchronization update ignored/i);
  });

  it('tracks connection-state feedback and can clear warnings', () => {
    const client = createLiveSyncClient('match-1');
    client.applyEvent({
      eventType: 'connection_state_changed',
      matchId: 'match-1',
      payload: {
        connectionState: 'disconnected',
        requiredAction: 'wait_for_reconnect_or_rejoin',
        syncState: 'disconnected_sync_lost',
        syncStateReason: 'reconnect_window_expired'
      }
    });

    expect(client.getState()).toMatchObject({
      connectionState: 'disconnected',
      requiredAction: 'wait_for_reconnect_or_rejoin',
      syncState: 'disconnected_sync_lost',
      syncStateReason: 'reconnect_window_expired'
    });
    expect(client.getState().warning).toMatch(/live synchronization was lost/i);

    client.resetWarning();
    expect(client.getState().warning).toBeNull();
  });

  it('supports listeners, version fallbacks, and unsubscribe lifecycle', () => {
    const client = createLiveSyncClient('match-1');
    const listener = vi.fn();
    const unsubscribe = client.subscribe(listener);

    client.applyEvent({
      eventType: 'timer_updated',
      matchId: 'match-1',
      payload: {
        stateVersion: 2,
        timerRemainingMs: 9000,
        turnOwnerId: 77
      }
    });
    expect(client.getState()).toMatchObject({
      lastAppliedVersion: 2,
      timerRemainingMs: 9000,
      turnOwnerId: null
    });
    expect(listener).toHaveBeenCalledTimes(1);

    client.applyEvent({
      eventType: 'turn_changed',
      matchId: 'match-1',
      payload: {
        timerRemainingMs: 8000
      }
    });
    expect(client.getState().warning).toMatch(/stale synchronization update ignored/i);

    client.applyEvent({
      eventType: 'connection_state_changed',
      matchId: 'match-1',
      payload: {
        connectionState: 'reconnecting',
        syncState: 'resyncing'
      }
    });
    expect(client.getState().warning).toMatch(/stale synchronization update ignored/i);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    client.applyEvent({
      eventType: 'turn_changed',
      matchId: 'match-1',
      payload: {
        toVersion: 3,
        turnOwnerId: 'player-3'
      }
    });
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('preserves connection and sync state when connection updates omit those fields', () => {
    const client = createLiveSyncClient('match-1');
    client.applyEvent({
      eventType: 'connection_state_changed',
      matchId: 'match-1',
      payload: {
        connectionState: 'reconnecting',
        syncState: 'resyncing'
      }
    });

    client.applyEvent({
      eventType: 'connection_state_changed',
      matchId: 'match-1',
      payload: {
        connectionState: null,
        requiredAction: 'wait_for_reconnect_or_rejoin',
        syncState: null
      }
    });

    expect(client.getState()).toMatchObject({
      connectionState: 'reconnecting',
      requiredAction: 'wait_for_reconnect_or_rejoin',
      syncState: 'resyncing'
    });
  });
});
