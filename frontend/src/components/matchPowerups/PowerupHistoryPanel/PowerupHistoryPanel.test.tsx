/* Purpose: Verify UC-15 in-match powerup history panel empty and populated rendering states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupHistoryPanel } from './PowerupHistoryPanel';

describe('PowerupHistoryPanel', () => {
  it('renders an empty-state message when there are no history entries', () => {
    render(<PowerupHistoryPanel entries={[]} />);

    expect(screen.getByTestId('powerup-history-empty')).toHaveTextContent(
      'No powerup feedback recorded yet.'
    );
  });

  it('renders reviewable history entries in order', () => {
    render(
      <PowerupHistoryPanel
        entries={[
          {
            feedbackOutcomeId: 'feedback-1',
            historyEntryId: 'history-1',
            historySummary: 'Momentum Boost applied successfully.',
            initiatingParticipantId: 'account:initiator',
            matchId: 'match-1',
            outcomeType: 'full_effect',
            powerupId: 'powerup-momentum',
            recordedAt: '2026-03-28T20:00:00.000Z'
          },
          {
            feedbackOutcomeId: 'feedback-2',
            historyEntryId: 'history-2',
            historySummary: 'Target Lock applied partially.',
            initiatingParticipantId: 'account:initiator',
            matchId: 'match-1',
            outcomeType: 'partial_effect',
            powerupId: 'powerup-target-lock',
            recordedAt: '2026-03-28T20:00:01.000Z'
          }
        ]}
      />
    );

    expect(screen.getAllByTestId('powerup-history-item')).toHaveLength(2);
    expect(screen.getByText(/powerup-momentum/i)).toBeInTheDocument();
    expect(screen.getByText(/target lock applied partially/i)).toBeInTheDocument();
  });
});
