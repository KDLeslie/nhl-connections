/* Purpose: Verify turnRealtimeSync forwards typed realtime events through its subscription wrapper. */
import { describe, expect, it, vi } from 'vitest';
import { createTurnRealtimeSyncClient } from './turnRealtimeSync';
import type { TurnRealtimeEvent } from './turnRealtimeSync';

describe('turnRealtimeSync', () => {
  it('forwards subscribed realtime events and returns an unsubscribe callback', () => {
    const unsubscribe = vi.fn();
    const subscribe: (listener: (event: TurnRealtimeEvent) => void) => () => void = vi.fn(
      (listener) => {
      listener({
        eventType: 'submission_validation_result',
        payload: {
          submissionId: 'submission-1',
          validationStatus: 'accepted'
        }
      });
      listener({
        eventType: 'match.turn.state',
        payload: {
          currentParticipantId: 'participant-2',
          mostRecentPlayer: '8477934',
          timerRemainingSeconds: 28
        }
      });
      return unsubscribe;
      }
    );

    const client = createTurnRealtimeSyncClient({ subscribe });
    const listener = vi.fn();
    const unsubscribeResult = client.subscribe(listener);

    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ eventType: 'submission_validation_result' })
    );
    expect(listener).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ eventType: 'match.turn.state' })
    );
    expect(unsubscribeResult).toBe(unsubscribe);
  });
});
