/* Purpose: Verify UC-46 reconnect lifecycle state transitions. */
import { describe, expect, it } from 'vitest';
import {
  createInitialReconnectLifecycleState,
  createReconnectLifecycleStore
} from './reconnectLifecycleState';

describe('reconnectLifecycleState', () => {
  it('creates an idle initial state', () => {
    expect(createInitialReconnectLifecycleState()).toEqual({
      lastUpdatedAt: null,
      message: null,
      phase: 'idle'
    });
  });

  it('updates phases and supports reset', () => {
    const store = createReconnectLifecycleStore({
      now: () => new Date('2026-04-01T12:00:00.000Z')
    });

    const reconnecting = store.beginReconnect();
    expect(reconnecting.phase).toBe('reconnecting');

    const resyncing = store.markResyncing();
    expect(resyncing.phase).toBe('resyncing');

    const inSync = store.markInSync();
    expect(inSync.phase).toBe('in_sync');

    const rejected = store.markRejected(
      'rejected_timer_expired',
      'Reconnect rejected: timer expired.'
    );
    expect(rejected.phase).toBe('rejected_timer_expired');

    store.reset();
    expect(store.getState().phase).toBe('idle');

    let observedPhase = 'idle';
    const unsubscribe = store.subscribe((next) => {
      observedPhase = next.phase;
    });
    store.beginReconnect();
    expect(observedPhase).toBe('reconnecting');
    unsubscribe();
  });

  it('uses the default clock when now() is not provided', () => {
    const store = createReconnectLifecycleStore();
    const result = store.beginReconnect();

    expect(result.phase).toBe('reconnecting');
    expect(typeof result.lastUpdatedAt).toBe('string');
    expect(result.lastUpdatedAt).not.toBeNull();
  });
});
