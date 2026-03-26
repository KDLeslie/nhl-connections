/* Purpose: Verify turnStateEvents applies state, desync, failure, and pause transitions deterministically. */
import { describe, expect, it } from 'vitest';
import { applyTurnStateRealtimeEvent } from './turnStateEvents';
import type { TurnIndicatorState } from '../types/turnIndicator';

const baseState: TurnIndicatorState = {
  activePlayerAvatar: null,
  activePlayerId: '8478402',
  activePlayerName: 'Connor McDavid',
  errorMessage: null,
  isPaused: false,
  isSpectator: false,
  matchId: 'match-1',
  participants: [],
  remainingMs: 28_000,
  resyncState: 'idle',
  serverTimestamp: '2026-03-20T18:00:00.000Z',
  statusMessage: null,
  turnId: 'turn-1'
};

describe('turnStateEvents', () => {
  it('applies authoritative state updates and clears resync errors', () => {
    const next = applyTurnStateRealtimeEvent(
      {
        ...baseState,
        errorMessage: 'Previous error',
        resyncState: 'failed',
        statusMessage: 'Previous error'
      },
      {
        eventType: 'match.turn.state',
        payload: {
          activePlayerId: '8477934',
          activePlayerName: 'Leon Draisaitl',
          currentParticipantId: 'participant-2',
          matchId: 'match-1',
          remainingMs: 19_500,
          serverTimestamp: '2026-03-20T18:00:10.500Z',
          turnId: 'turn-2'
        }
      }
    );

    expect(next.activePlayerId).toBe('8477934');
    expect(next.activePlayerName).toBe('Leon Draisaitl');
    expect(next.remainingMs).toBe(19_500);
    expect(next.resyncState).toBe('idle');
    expect(next.errorMessage).toBeNull();
    expect(next.statusMessage).toBeNull();
  });

  it('applies desync events by setting the resyncing status copy', () => {
    const next = applyTurnStateRealtimeEvent(baseState, {
      eventType: 'match.turn.desync',
      payload: {
        matchId: 'match-1',
        participantId: 'participant-1',
        resyncRequestedAt: '2026-03-20T18:00:12.000Z'
      }
    });

    expect(next.resyncState).toBe('resyncing');
    expect(next.statusMessage).toMatch(/resyncing turn state/i);
  });

  it('applies resync-failed events by exposing the failure message', () => {
    const next = applyTurnStateRealtimeEvent(baseState, {
      eventType: 'match.turn.resync.failed',
      payload: {
        errorMessage: 'Snapshot refresh failed.',
        matchId: 'match-1',
        participantId: 'participant-1',
        serverTimestamp: '2026-03-20T18:00:13.000Z'
      }
    });

    expect(next.resyncState).toBe('failed');
    expect(next.errorMessage).toBe('Snapshot refresh failed.');
    expect(next.statusMessage).toBe('Snapshot refresh failed.');
  });

  it('applies pause events by preserving turn identity and showing pause messaging', () => {
    const next = applyTurnStateRealtimeEvent(baseState, {
      eventType: 'match.turn.pause',
      payload: {
        activePlayerId: '8478402',
        matchId: 'match-1',
        serverTimestamp: '2026-03-20T18:00:14.000Z',
        statusMessage: 'Waiting for the active player to reconnect.',
        turnId: 'turn-3'
      }
    });

    expect(next.isPaused).toBe(true);
    expect(next.activePlayerId).toBe('8478402');
    expect(next.turnId).toBe('turn-3');
    expect(next.statusMessage).toMatch(/waiting for the active player to reconnect/i);
  });
});
