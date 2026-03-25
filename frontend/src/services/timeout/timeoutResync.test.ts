/* Purpose: Verify timeoutResync applies realtime events and resolves/fails authoritative resync requests deterministically. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMatchTimeoutResync } from './timeoutApi';
import {
  applyTimeoutRealtimeEvent,
  requestTimeoutResync
} from './timeoutResync';
import { createInitialTimeoutViewState } from './timeoutViewState';

vi.mock('./timeoutApi', () => ({
  getMatchTimeoutResync: vi.fn()
}));

describe('timeoutResync', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('applies timeout.resolved and timer.resync realtime events to timeout view state', () => {
    const base = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const resolved = applyTimeoutRealtimeEvent(base, {
      eventType: 'timeout.resolved',
      payload: {
        matchId: 'match-10',
        outcome: 'eliminated',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:01.000Z',
        winnerParticipantId: null
      }
    });
    const resyncing = applyTimeoutRealtimeEvent(base, {
      eventType: 'timer.resync',
      payload: {
        activeParticipantId: 'participant-2',
        expiresAt: '2026-03-24T00:00:10.000Z',
        matchId: 'match-10',
        turnId: 'turn-1',
        version: 2
      }
    });

    expect(resolved.isSubmissionBlocked).toBe(true);
    expect(resolved.timeoutResult?.participantId).toBe('participant-1');
    expect(resyncing.resyncState).toBe('resyncing');
  });

  it('requests timeout resync successfully and applies authoritative snapshot payload', async () => {
    const mockedGetMatchTimeoutResync = vi.mocked(getMatchTimeoutResync);
    mockedGetMatchTimeoutResync.mockResolvedValue({
      activeParticipantId: 'participant-2',
      expiresAt: '2026-03-24T00:00:10.000Z',
      matchId: 'match-10',
      remainingMs: 900,
      serverTimestamp: '2026-03-24T00:00:09.100Z',
      timeoutResult: null,
      turnId: 'turn-1',
      version: 5
    });

    const base = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const result = await requestTimeoutResync({
      currentState: base,
      matchId: 'match-10',
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      turnId: 'turn-1'
    });

    expect(result.resyncState).toBe('idle');
    expect(result.remainingMs).toBe(900);
    expect(result.lastResyncVersion).toBe(5);
  });

  it('marks timeout state as failed when authoritative resync fetch throws', async () => {
    const mockedGetMatchTimeoutResync = vi.mocked(getMatchTimeoutResync);
    mockedGetMatchTimeoutResync.mockRejectedValue(new Error('resync failed'));

    const base = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const result = await requestTimeoutResync({
      currentState: base,
      matchId: 'match-10',
      sessionContext: {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        playerType: 'guest_user'
      },
      turnId: 'turn-1'
    });

    expect(result.resyncState).toBe('failed');
    expect(result.statusMessage).toMatch(/unable to resync/i);
  });
});
