/* Purpose: Verify timeout realtime client normalizes outcomes, forwards resync payloads, and supports unsubscribe behavior. */
import { describe, expect, it } from 'vitest';
import { createTimeoutRealtimeClient } from './timeoutRealtime';

describe('timeoutRealtime', () => {
  it('normalizes timeout outcomes and forwards timer resync payloads', () => {
    const client = createTimeoutRealtimeClient();
    const observedEvents: string[] = [];
    const observedOutcomes: string[] = [];
    const observedVersions: number[] = [];

    const unsubscribe = client.subscribe((event) => {
      observedEvents.push(event.eventType);
      if (event.eventType === 'timeout.resolved') {
        observedOutcomes.push(event.payload.outcome);
      }
      if (event.eventType === 'timer.resync') {
        observedVersions.push(event.payload.version);
      }
    });

    client.publish({
      eventType: 'timeout.resolved',
      payload: {
        matchId: 'match-10',
        outcome: 'unexpected' as never,
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:02.000Z',
        winnerParticipantId: null
      }
    });
    client.publish({
      eventType: 'timer.resync',
      payload: {
        activeParticipantId: 'participant-2',
        expiresAt: '2026-03-24T00:00:10.000Z',
        matchId: 'match-10',
        turnId: 'turn-1',
        version: 3
      }
    });

    expect(observedEvents).toEqual(['timeout.resolved', 'timer.resync']);
    expect(observedOutcomes).toEqual(['eliminated']);
    expect(observedVersions).toEqual([3]);

    unsubscribe();
    client.publish({
      eventType: 'timeout.resolved',
      payload: {
        matchId: 'match-10',
        outcome: 'match_ended',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:02.000Z',
        winnerParticipantId: 'participant-2'
      }
    });

    expect(observedEvents).toHaveLength(2);
  });
});
