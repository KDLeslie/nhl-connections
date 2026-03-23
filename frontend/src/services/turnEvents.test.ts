/* Purpose: Verify turnEvents reducer applies each UC-07 realtime event branch to UI state. */
import { describe, expect, it } from 'vitest';
import {
  applyTurnRealtimeEvent,
  INITIAL_TURN_REALTIME_UI_STATE
} from './turnEvents';

describe('turnEvents', () => {
  it('maps validation pending, rejected, accepted, rate-limited, and timer tick updates', () => {
    const pending = applyTurnRealtimeEvent(INITIAL_TURN_REALTIME_UI_STATE, {
      eventType: 'match.turn.validation.pending',
      payload: {
        attemptId: 'attempt-1',
        matchId: 'match-1',
        serverTimestamp: '2026-03-20T18:00:00.000Z',
        turnId: 'turn-1'
      }
    });
    const rejected = applyTurnRealtimeEvent(pending, {
      eventType: 'match.turn.guess.rejected',
      payload: {
        attemptId: 'attempt-1',
        displayMode: 'full_screen',
        matchId: 'match-1',
        reason: 'Invalid teammate.',
        serverTimestamp: '2026-03-20T18:00:00.500Z',
        turnId: 'turn-1'
      }
    });
    const accepted = applyTurnRealtimeEvent(rejected, {
      eventType: 'match.turn.guess.accepted',
      payload: {
        attemptId: 'attempt-2',
        matchId: 'match-1',
        nextPlayerId: 'participant-2',
        serverTimestamp: '2026-03-20T18:00:01.000Z',
        turnId: 'turn-1'
      }
    });
    const limited = applyTurnRealtimeEvent(accepted, {
      eventType: 'match.turn.rate_limited',
      payload: {
        cooldownUntil: '2026-03-20T18:00:04.000Z',
        matchId: 'match-1',
        message: 'Too many guesses.',
        playerId: 'participant-1',
        serverTimestamp: '2026-03-20T18:00:02.000Z',
        turnId: 'turn-1'
      }
    });
    const tick = applyTurnRealtimeEvent(limited, {
      eventType: 'match.turn.timer.tick',
      payload: {
        matchId: 'match-1',
        remainingMs: 14500,
        serverTimestamp: '2026-03-20T18:00:02.100Z',
        turnId: 'turn-1'
      }
    });

    expect(pending).toMatchObject({
      isValidating: true,
      latestStatus: 'pending'
    });
    expect(rejected).toMatchObject({
      isValidating: false,
      latestStatus: 'rejected'
    });
    expect(accepted).toMatchObject({
      latestStatus: 'accepted'
    });
    expect(limited).toMatchObject({
      cooldownUntil: '2026-03-20T18:00:04.000Z',
      latestStatus: 'rate_limited'
    });
    expect(tick).toMatchObject({
      remainingMs: 14500
    });
  });
});
