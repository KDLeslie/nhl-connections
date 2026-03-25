/* Purpose: Verify the UC-40 live-match UI applies authoritative events immediately and ignores stale ones. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LiveMatchView } from '../../src/components/liveMatchView/liveMatchView';
import {
  applyAuthoritativeStateEvent,
  createInitialVersionGuardState,
  type AuthoritativeStateEvent
} from '../../src/services/realtime/versionGuard';

describe('UC-40 live update UI integration', () => {
  it('applies the latest authoritative update and ignores older state versions', () => {
    const initial = createInitialVersionGuardState<{
      matchId: string;
      phase: string;
      stateVersion: number;
      timerRemainingMs: number;
      turnOwnerParticipantId: string;
    }>();
    const version1: AuthoritativeStateEvent<{
      matchId: string;
      phase: string;
      stateVersion: number;
      timerRemainingMs: number;
      turnOwnerParticipantId: string;
    }> = {
      eventType: 'authoritative_state_updated',
      payload: {
        batchWindowMs: 0,
        batched: false,
        matchId: 'match-uc40',
        publishedAt: '2026-03-25T12:00:00.000Z',
        state: {
          matchId: 'match-uc40',
          phase: 'active_play',
          stateVersion: 1,
          timerRemainingMs: 8000,
          turnOwnerParticipantId: 'participant-host'
        },
        stateVersion: 1
      }
    };
    const staleVersion0: AuthoritativeStateEvent<{
      matchId: string;
      phase: string;
      stateVersion: number;
      timerRemainingMs: number;
      turnOwnerParticipantId: string;
    }> = {
      eventType: 'authoritative_state_updated',
      payload: {
        batchWindowMs: 0,
        batched: false,
        matchId: 'match-uc40',
        publishedAt: '2026-03-25T11:59:59.000Z',
        state: {
          matchId: 'match-uc40',
          phase: 'pregame',
          stateVersion: 0,
          timerRemainingMs: 12000,
          turnOwnerParticipantId: 'participant-guest'
        },
        stateVersion: 0
      }
    };

    const latest = applyAuthoritativeStateEvent(
      applyAuthoritativeStateEvent(initial, version1),
      staleVersion0
    );

    render(
      React.createElement(LiveMatchView, {
        matchId: latest.latestState!.matchId,
        phase: latest.latestState!.phase,
        stateVersion: latest.latestState!.stateVersion,
        timerRemainingMs: latest.latestState!.timerRemainingMs,
        turnOwnerLabel: latest.latestState!.turnOwnerParticipantId
      })
    );

    expect(screen.getByTestId('live-match-view-version')).toHaveTextContent('Version 1');
    expect(screen.getByTestId('live-match-view-phase')).toHaveTextContent('active_play');
    expect(screen.getByTestId('live-match-view-turn-owner')).toHaveTextContent(
      'participant-host'
    );
  });
});
