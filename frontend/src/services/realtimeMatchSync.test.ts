/* Purpose: Verify the realtimeMatchSync helper forwards typed realtime events to subscribers. */
import { describe, expect, it } from 'vitest';
import { createRealtimeMatchSyncClient, type MatchRealtimeEvent } from './realtimeMatchSync';

describe('realtimeMatchSync', () => {
  it('forwards subscribed realtime events and supports unsubscribe', () => {
    const listeners = new Set<(event: MatchRealtimeEvent) => void>();
    const client = createRealtimeMatchSyncClient({
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    });
    const observed: MatchRealtimeEvent[] = [];
    const unsubscribe = client.subscribe((event) => {
      observed.push(event);
    });

    for (const listener of listeners) {
      listener({
        eventType: 'match.join.accepted',
        payload: {
          matchId: 'PUBLIC-1',
          matchStatus: 'forming',
          playerSlotId: 'participant-1'
        }
      });
    }
    expect(observed.length).toBe(1);
    unsubscribe();
    expect(listeners.size).toBe(0);
  });
});
