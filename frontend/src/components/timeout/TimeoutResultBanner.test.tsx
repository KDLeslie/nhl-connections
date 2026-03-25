/* Purpose: Verify timeout result banner copy and submission-blocking guidance for elimination and match-end outcomes. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TimeoutResultBanner } from './TimeoutResultBanner';
import type { TimeoutResultViewState } from '../../services/timeout/timeoutViewState';

function createTimeoutResult(
  overrides: Partial<TimeoutResultViewState> = {}
): TimeoutResultViewState {
  return {
    matchId: 'match-10',
    outcome: 'eliminated',
    participantId: 'participant-1',
    reason: 'timeout',
    resolvedAt: '2026-03-24T00:00:01.000Z',
    winnerParticipantId: null,
    ...overrides
  };
}

describe('TimeoutResultBanner', () => {
  it('renders nothing when no timeout result exists yet', () => {
    render(
      <TimeoutResultBanner
        currentParticipantId="participant-1"
        timeoutResult={null}
      />
    );

    expect(screen.queryByTestId('timeout-result-banner')).not.toBeInTheDocument();
  });

  it('renders elimination messaging and submission blocking for the timed-out participant', () => {
    render(
      <TimeoutResultBanner
        currentParticipantId="participant-1"
        timeoutResult={createTimeoutResult()}
      />
    );

    expect(screen.getByTestId('timeout-result-message')).toHaveTextContent(
      'participant-1 was eliminated after the turn timer expired.'
    );
    expect(screen.getByTestId('timeout-result-timestamp')).toHaveTextContent(
      'Resolved at: 2026-03-24T00:00:01.000Z'
    );
    expect(screen.getByTestId('timeout-result-reason')).toHaveTextContent('Reason: timeout');
    expect(screen.getByTestId('timeout-result-submission-blocked')).toBeInTheDocument();
  });

  it('omits submission blocking guidance for non-timed-out participants', () => {
    render(
      <TimeoutResultBanner
        currentParticipantId="participant-2"
        timeoutResult={createTimeoutResult()}
      />
    );

    expect(screen.queryByTestId('timeout-result-submission-blocked')).not.toBeInTheDocument();
  });

  it('renders match-ended messaging with winner details when present', () => {
    render(
      <TimeoutResultBanner
        currentParticipantId="participant-2"
        timeoutResult={createTimeoutResult({
          outcome: 'match_ended',
          winnerParticipantId: 'participant-2'
        })}
      />
    );

    expect(screen.getByTestId('timeout-result-message')).toHaveTextContent(
      'Match ended by timeout. Winner: participant-2.'
    );
  });

  it('renders match-ended messaging without winner details when absent', () => {
    render(
      <TimeoutResultBanner
        currentParticipantId="participant-2"
        timeoutResult={createTimeoutResult({
          outcome: 'match_ended',
          winnerParticipantId: null
        })}
      />
    );

    expect(screen.getByTestId('timeout-result-message')).toHaveTextContent('Match ended by timeout.');
  });
});
