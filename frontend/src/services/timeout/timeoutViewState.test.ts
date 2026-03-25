/* Purpose: Verify timeout view-state reducers cover elimination, match-end, resync, and failure branches deterministically. */
import { describe, expect, it } from 'vitest';
import {
  applyTimeoutResolved,
  applyTimeoutResyncSnapshot,
  createInitialTimeoutViewState,
  isTimeoutResolved,
  markTimeoutResyncFailed,
  markTimeoutResyncing
} from './timeoutViewState';

describe('timeoutViewState', () => {
  it('creates initial idle state and reports unresolved timeout status', () => {
    const state = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    expect(state).toMatchObject({
      isSubmissionBlocked: false,
      matchId: 'match-10',
      resyncState: 'idle',
      timeoutResult: null,
      turnId: 'turn-1'
    });
    expect(isTimeoutResolved(state)).toBe(false);
  });

  it('applies eliminated timeout result and blocks submissions for timed-out participants', () => {
    const initial = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const resolved = applyTimeoutResolved(initial, {
      matchId: 'match-10',
      outcome: 'eliminated',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-03-24T00:00:02.000Z',
      winnerParticipantId: null
    });

    expect(resolved.isSubmissionBlocked).toBe(true);
    expect(resolved.eliminatedParticipantIds).toEqual(['participant-1']);
    expect(resolved.statusMessage).toMatch(/eliminated/i);
    expect(isTimeoutResolved(resolved)).toBe(true);
  });

  it('applies match-ended timeout messages with and without explicit winner fields', () => {
    const initial = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const withWinner = applyTimeoutResolved(initial, {
      matchId: 'match-10',
      outcome: 'match_ended',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-03-24T00:00:02.000Z',
      winnerParticipantId: 'participant-2'
    });
    const withoutWinner = applyTimeoutResolved(initial, {
      matchId: 'match-10',
      outcome: 'match_ended',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-03-24T00:00:02.000Z',
      winnerParticipantId: null
    });

    expect(withWinner.statusMessage).toMatch(/winner: participant-2/i);
    expect(withoutWinner.statusMessage).toBe('Match ended by timeout.');
  });

  it('applies resync snapshots for both unresolved and resolved timeout states', () => {
    const base = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const unresolvedSnapshotState = applyTimeoutResyncSnapshot(base, {
      activeParticipantId: 'participant-1',
      expiresAt: '2026-03-24T00:00:10.000Z',
      matchId: 'match-10',
      remainingMs: 4500,
      serverTimestamp: '2026-03-24T00:00:05.500Z',
      timeoutResult: null,
      turnId: 'turn-1',
      version: 3
    });

    const resolvedSnapshotState = applyTimeoutResyncSnapshot(base, {
      activeParticipantId: 'participant-2',
      expiresAt: '2026-03-24T00:00:00.000Z',
      matchId: 'match-10',
      remainingMs: 0,
      serverTimestamp: '2026-03-24T00:00:10.000Z',
      timeoutResult: {
        matchId: 'match-10',
        outcome: 'eliminated',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:10.000Z',
        winnerParticipantId: null
      },
      turnId: 'turn-1',
      version: 4
    });

    expect(unresolvedSnapshotState.isSubmissionBlocked).toBe(false);
    expect(unresolvedSnapshotState.timeoutResult).toBeNull();
    expect(unresolvedSnapshotState.lastResyncVersion).toBe(3);
    expect(resolvedSnapshotState.isSubmissionBlocked).toBe(true);
    expect(resolvedSnapshotState.timeoutResult?.participantId).toBe('participant-1');
    expect(resolvedSnapshotState.lastResyncVersion).toBe(4);
  });

  it('marks resyncing and failed states with deterministic copy', () => {
    const base = createInitialTimeoutViewState({
      matchId: 'match-10',
      turnId: 'turn-1'
    });

    const resyncing = markTimeoutResyncing(base);
    const failed = markTimeoutResyncFailed(resyncing, 'Resync request failed.');

    expect(resyncing.resyncState).toBe('resyncing');
    expect(resyncing.statusMessage).toMatch(/resyncing/i);
    expect(failed.resyncState).toBe('failed');
    expect(failed.statusMessage).toBe('Resync request failed.');
  });
});
