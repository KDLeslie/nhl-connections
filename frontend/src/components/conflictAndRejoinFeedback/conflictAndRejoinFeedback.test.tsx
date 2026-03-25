/* Purpose: Verify the UC-40 conflict/rejoin panel renders active and terminal timer-loss feedback. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConflictAndRejoinFeedback } from './conflictAndRejoinFeedback';

describe('ConflictAndRejoinFeedback', () => {
  it('renders the active rejoin guidance before timer loss', () => {
    render(
      <ConflictAndRejoinFeedback
        canRejoin
        conflictMessage="Opponent moved first."
        timerLossApplied={false}
      />
    );

    expect(screen.getByTestId('conflict-feedback-message')).toHaveTextContent(
      'Opponent moved first.'
    );
    expect(screen.getByTestId('rejoin-feedback-status')).toHaveTextContent(
      'Reconnect before timer loss to continue this match.'
    );
  });

  it('renders the terminal timer-loss state after rejoin closes', () => {
    render(
      <ConflictAndRejoinFeedback
        canRejoin={false}
        conflictMessage={null}
        timerLossApplied
      />
    );

    expect(screen.getByTestId('rejoin-feedback-status')).toHaveTextContent(
      'Timer loss applied. Rejoin is no longer available.'
    );
  });

  it('renders the unavailable rejoin state when timer loss has not fired but rejoin is blocked', () => {
    render(
      <ConflictAndRejoinFeedback
        canRejoin={false}
        conflictMessage={null}
        timerLossApplied={false}
      />
    );

    expect(screen.getByTestId('conflict-feedback-message')).toHaveTextContent(
      'No conflict. Your latest authoritative state is current.'
    );
    expect(screen.getByTestId('rejoin-feedback-status')).toHaveTextContent(
      'Rejoin currently unavailable.'
    );
  });
});
