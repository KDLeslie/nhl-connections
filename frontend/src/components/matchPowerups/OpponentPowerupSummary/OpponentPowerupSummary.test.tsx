/* Purpose: Verify UC-16 reconnect summary rendering for empty and ordered multi-summary states. */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OpponentPowerupSummary } from './OpponentPowerupSummary';

describe('OpponentPowerupSummary', () => {
  it('renders nothing when reconnect summaries are absent', () => {
    render(<OpponentPowerupSummary summaries={[]} />);

    expect(screen.queryByTestId('opponent-powerup-summary')).toBeNull();
  });

  it('renders reconnect summaries in authoritative sequence order', () => {
    render(
      <OpponentPowerupSummary
        summaries={[
          {
            authoritativeStateVersion: 4,
            initiatingParticipantId: 'account:opponent',
            participantId: 'account:viewer',
            powerupId: 'powerup-2',
            publishedAt: '2026-03-29T18:30:04.000Z',
            reconnectSummaryId: 'reconnect-2',
            sequenceNumber: 2,
            summaryMessage: 'Second summary',
            usageOutcomeId: 'usage-2'
          },
          {
            authoritativeStateVersion: 3,
            initiatingParticipantId: 'account:opponent',
            participantId: 'account:viewer',
            powerupId: 'powerup-1',
            publishedAt: '2026-03-29T18:30:03.000Z',
            reconnectSummaryId: 'reconnect-1',
            sequenceNumber: 1,
            summaryMessage: 'First summary',
            usageOutcomeId: 'usage-1'
          }
        ]}
      />
    );

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('First summary');
    expect(items[1]).toHaveTextContent('Second summary');
  });
});
