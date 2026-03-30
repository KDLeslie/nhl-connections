/* Purpose: Verify match-assignment notices for idle, matched, delay, requeue, timeout, and fallback searching branches. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { RankedMatchmakingState } from '../../../state/matchmaking/rankedMatchmakingState';
import { MatchAssignmentNotice } from './MatchAssignmentNotice';

function createState(overrides: Partial<RankedMatchmakingState> = {}): RankedMatchmakingState {
  return {
    activeBandState: 'initial',
    isRealtimeConnected: true,
    lastError: null,
    lastUpdatedAt: '2026-03-21T00:00:00.000Z',
    matchId: null,
    message: 'Searching for in-band opponents with connection priority.',
    messageCode: 'RANKED_QUEUE_SEARCHING',
    participantId: null,
    preferredOpponentClass: 'none',
    ratingStatus: 'established',
    requestId: 'request-notice',
    status: 'searching_initial_band',
    timeoutAt: '2026-03-21T00:00:45.000Z',
    viewState: 'searching',
    waitProgressSeconds: 5,
    ...overrides
  };
}

describe('MatchAssignmentNotice', () => {
  it('renders idle state when no ranked request is active', () => {
    render(
      <MatchAssignmentNotice
        state={createState({
          requestId: null,
          status: null,
          viewState: 'idle'
        })}
      />
    );

    expect(screen.getByTestId('match-assignment-notice-idle')).toBeInTheDocument();
    expect(screen.getByText(/no active ranked queue request/i)).toBeInTheDocument();
  });

  it('renders matched assignment details when match id is available', () => {
    render(
      <MatchAssignmentNotice
        state={createState({
          matchId: 'match-456',
          messageCode: 'RANKED_QUEUE_MATCHED',
          status: 'matched',
          viewState: 'matched'
        })}
      />
    );

    expect(screen.getByTestId('match-assignment-notice-matched')).toBeInTheDocument();
    expect(screen.getByText(/match-456/i)).toBeInTheDocument();
  });

  it('renders delay, requeue, timeout, and fallback searching branches', () => {
    const { rerender } = render(
      <MatchAssignmentNotice
        state={createState({
          message: 'Creation delayed while session retries.',
          messageCode: 'RANKED_QUEUE_CREATION_DELAY',
          status: 'requeued_after_creation_failure',
          viewState: 'delayed'
        })}
      />
    );

    expect(screen.getByTestId('match-assignment-notice-delay')).toBeInTheDocument();

    rerender(
      <MatchAssignmentNotice
        state={createState({
          message: 'Requeued and searching resumed.',
          messageCode: 'RANKED_QUEUE_REQUEUED',
          status: 'requeued_after_creation_failure',
          viewState: 'requeued'
        })}
      />
    );
    expect(screen.getByTestId('match-assignment-notice-requeued')).toBeInTheDocument();

    rerender(
      <MatchAssignmentNotice
        state={createState({
          message: 'No acceptable opponent was found before timeout.',
          messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
          status: 'timed_out',
          viewState: 'timed_out'
        })}
      />
    );
    expect(screen.getByTestId('match-assignment-notice-timeout')).toBeInTheDocument();

    rerender(
      <MatchAssignmentNotice
        state={createState({
          matchId: null,
          messageCode: 'RANKED_QUEUE_MATCHED',
          status: 'matched',
          viewState: 'matched'
        })}
      />
    );
    expect(screen.getByTestId('match-assignment-notice-searching')).toBeInTheDocument();
  });
});
