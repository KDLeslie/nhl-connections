/* Purpose: Verify chain entry list ordering and long-chain collapse behavior with inline link explanation rows. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChainEntryList } from './ChainEntryList';

function createEntries(count: number) {
  return Array.from({ length: count }, (_, orderIndex) => ({
    displayName: `Player ${orderIndex}`,
    entryId: `chain-entry-${orderIndex}`,
    explanationDetail: orderIndex === 0 ? null : {
      supportingRecords: [
        {
          explanationText: `Connection accepted for Player ${orderIndex}`,
          gameType: 'regular_season' as const,
          isPrimary: true,
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      ],
      transparencyWarning: null
    },
    orderIndex,
    playerId: `player-${orderIndex}`,
    submittedAt: '2026-03-20T18:00:00.000Z',
    submittedByParticipantId: `participant-${orderIndex}`,
    validationDetail: null,
    validationDetailId: null
  }));
}

describe('ChainEntryList', () => {
  it('renders all entries and no collapse control when below threshold', () => {
    render(
      <ChainEntryList
        collapseThreshold={5}
        entries={createEntries(3)}
      />
    );

    expect(screen.queryByRole('button', { name: /show older entries/i })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(3);
    expect(screen.getByTestId('chain-entry-newest-badge')).toHaveTextContent('Newest');
  });

  it('collapses long chains and expands when requested', async () => {
    const user = userEvent.setup();

    render(
      <ChainEntryList
        collapseThreshold={3}
        entries={createEntries(5)}
      />
    );

    expect(screen.getByRole('button', { name: /show older entries/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(3);
    expect(screen.getAllByTestId('chain-entry-connection-bundle')).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: /show older entries/i }));
    expect(screen.getByRole('button', { name: /show newest entries only/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(5);
    expect(screen.getAllByTestId('chain-entry-connection-bundle')).toHaveLength(4);
  });

  it('auto-scrolls to the newest entry when a new player is added', async () => {
    const { rerender } = render(
      <ChainEntryList
        collapseThreshold={10}
        entries={createEntries(2)}
      />
    );

    const scrollContainer = document.querySelector('.chain-entry-list-scroll') as HTMLDivElement;
    expect(scrollContainer).not.toBeNull();
    Object.defineProperty(scrollContainer, 'scrollHeight', {
      configurable: true,
      value: 420
    });
    scrollContainer.scrollTop = 0;

    rerender(
      <ChainEntryList
        collapseThreshold={10}
        entries={createEntries(3)}
      />
    );

    expect(scrollContainer.scrollTop).toBe(420);
  });
});
