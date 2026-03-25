/* Purpose: Verify UC-40 version-guard logic ignores stale updates and applies newer authoritative state. */
import { describe, expect, it } from 'vitest';
import {
  applyAuthoritativeStateEvent,
  createInitialVersionGuardState
} from './versionGuard';

describe('versionGuard', () => {
  it('ignores lower incoming versions after a higher version has already been applied', () => {
    const initial = createInitialVersionGuardState<{ stateVersion: number; turnOwnerParticipantId: string }>();
    const version2 = applyAuthoritativeStateEvent(initial, {
      eventType: 'authoritative_state_updated',
      payload: {
        batchWindowMs: 0,
        batched: false,
        matchId: 'match-1',
        publishedAt: '2026-03-25T12:00:00.000Z',
        state: {
          stateVersion: 2,
          turnOwnerParticipantId: 'participant-2'
        },
        stateVersion: 2
      }
    });
    const stale = applyAuthoritativeStateEvent(version2, {
      eventType: 'authoritative_state_updated',
      payload: {
        batchWindowMs: 0,
        batched: false,
        matchId: 'match-1',
        publishedAt: '2026-03-25T11:59:59.000Z',
        state: {
          stateVersion: 1,
          turnOwnerParticipantId: 'participant-1'
        },
        stateVersion: 1
      }
    });

    expect(stale.highestAppliedVersion).toBe(2);
    expect(stale.latestState?.turnOwnerParticipantId).toBe('participant-2');
  });
});
