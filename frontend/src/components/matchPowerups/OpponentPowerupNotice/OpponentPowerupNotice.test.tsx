/* Purpose: Verify UC-16 live opponent notice rendering and ordering metadata visibility. */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OpponentPowerupNotice } from './OpponentPowerupNotice';

const baseNotice = {
  activationRequestId: 'activation-1',
  affectedView: {
    availableActionsChanged: true,
    chainStateChanged: false,
    timerStateChanged: true,
    turnStateChanged: true
  },
  authoritativeStateVersion: 3,
  effectSummary: 'Target Lock prevented one action this turn.',
  headlineText: 'account:opponent activated Target Lock.',
  initiatingParticipantId: 'account:opponent',
  matchId: 'match-1',
  powerupId: 'powerup-target-lock',
  presentationMode: 'rich_notice' as const,
  publishedAt: '2026-03-29T18:30:00.000Z',
  recipientParticipantId: 'account:viewer',
  sequenceNumber: 2,
  usageOutcomeId: 'usage-2'
};

describe('OpponentPowerupNotice', () => {
  it('renders nothing when no notice exists', () => {
    render(<OpponentPowerupNotice notice={null} orderedNotices={[]} />);

    expect(screen.queryByTestId('opponent-powerup-notice')).toBeNull();
  });

  it('renders headline, effect, and sequence for the latest notice', () => {
    render(<OpponentPowerupNotice notice={baseNotice} orderedNotices={[baseNotice]} />);

    expect(screen.getByTestId('opponent-powerup-notice-headline')).toHaveTextContent(
      'activated Target Lock'
    );
    expect(screen.getByTestId('opponent-powerup-notice-summary')).toHaveTextContent(
      'Target Lock prevented one action this turn.'
    );
    expect(screen.getByTestId('opponent-powerup-notice-sequence')).toHaveTextContent('Sequence 2');
    expect(screen.queryByTestId('opponent-powerup-notice-queue-size')).toBeNull();
  });

  it('shows ordered queue size when multiple notices are retained', () => {
    render(
      <OpponentPowerupNotice
        notice={baseNotice}
        orderedNotices={[
          {
            ...baseNotice,
            sequenceNumber: 1,
            usageOutcomeId: 'usage-1'
          },
          baseNotice
        ]}
      />
    );

    expect(screen.getByTestId('opponent-powerup-notice-queue-size')).toHaveTextContent(
      '2 opponent usage notices in order.'
    );
  });
});
