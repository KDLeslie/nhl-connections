/* Purpose: Verify UC-45 match progress store updates. */
import { describe, expect, it, vi } from 'vitest';
import { createMatchProgressStore } from './matchProgressStore';

describe('matchProgressStore', () => {
  it('applies accepted submissions to progress state', () => {
    const store = createMatchProgressStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.applyAccepted({
      canonicalPlayerId: 'player-1',
      turnId: 'turn-2'
    });

    expect(store.getState().currentPlayerId).toBe('player-1');
    expect(store.getState().chainPlayerIds).toEqual(['player-1']);
    expect(store.getState().turnId).toBe('turn-2');
    expect(listener).toHaveBeenCalled();
  });

  it('resets to initial state', () => {
    const store = createMatchProgressStore();
    store.applyAccepted({
      canonicalPlayerId: 'player-2',
      turnId: 'turn-3'
    });

    store.reset();
    expect(store.getState().chainPlayerIds).toEqual([]);
    expect(store.getState().currentPlayerId).toBe(null);
    expect(store.getState().turnId).toBe(null);
  });

  it('unsubscribes listeners returned from subscribe', () => {
    const store = createMatchProgressStore();
    const listener = vi.fn();

    const unsubscribe = store.subscribe(listener);
    unsubscribe();

    store.applyAccepted({
      canonicalPlayerId: 'player-3',
      turnId: 'turn-4'
    });

    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps existing turnId when accepted payload omits turnId', () => {
    const store = createMatchProgressStore();

    store.applyAccepted({
      canonicalPlayerId: 'player-1',
      turnId: 'turn-1'
    });

    store.applyAccepted({
      canonicalPlayerId: 'player-2'
    });

    expect(store.getState().turnId).toBe('turn-1');
    expect(store.getState().chainPlayerIds).toEqual(['player-1', 'player-2']);
  });
});
