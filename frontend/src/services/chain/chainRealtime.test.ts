/* Purpose: Verify chain realtime client publishes normalized events and supports unsubscribe behavior. */
import { describe, expect, it } from 'vitest';
import { createChainRealtimeClient } from './chainRealtime';

describe('chainRealtime', () => {
  it('normalizes updated events and reason values while forwarding errors', () => {
    const client = createChainRealtimeClient();
    const observedEvents: string[] = [];
    const reasons: string[] = [];
    const versions: number[] = [];

    const unsubscribe = client.subscribe((event) => {
      observedEvents.push(event.eventType);
      if (event.eventType === 'chain.updated') {
        versions.push(event.payload.version);
      }
      if (event.eventType === 'chain.resync_required') {
        reasons.push(event.payload.reason);
      }
    });

    client.publish({
      eventType: 'chain.updated',
      payload: {
        entries: [],
        lastUpdatedAt: '',
        matchId: '',
        version: -1
      }
    });
    client.publish({
      eventType: 'chain.resync_required',
      payload: {
        matchId: 'match-1',
        reason: 'mystery' as never
      }
    });
    client.publish({
      eventType: 'chain.resync_failed',
      payload: {
        error: 'snapshot timeout',
        matchId: 'match-1'
      }
    });

    expect(observedEvents).toEqual([
      'chain.updated',
      'chain.resync_required',
      'chain.resync_failed'
    ]);
    expect(versions[0]).toBe(0);
    expect(reasons[0]).toBe('mismatch');

    unsubscribe();
    client.publish({
      eventType: 'chain.updated',
      payload: {
        entries: [],
        lastUpdatedAt: '2026-03-20T18:00:00.000Z',
        matchId: 'match-1',
        version: 1
      }
    });
    expect(observedEvents).toHaveLength(3);
  });
});
