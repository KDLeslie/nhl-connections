/* Purpose: Verify chain entry list ordering, long-chain collapse behavior, and detail selection callbacks. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChainEntryList } from './ChainEntryList';

function createEntries(count: number) {
  return Array.from({ length: count }, (_, orderIndex) => ({
    displayName: `Player ${orderIndex}`,
    entryId: `chain-entry-${orderIndex}`,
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
    const onSelectEntry = vi.fn();

    render(
      <ChainEntryList
        collapseThreshold={3}
        entries={createEntries(5)}
        onSelectEntry={onSelectEntry}
      />
    );

    expect(screen.getByRole('button', { name: /show older entries/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(3);

    await user.click(screen.getAllByRole('button', { name: /view details/i })[0]);
    expect(onSelectEntry).toHaveBeenCalledWith(expect.objectContaining({
      entryId: 'chain-entry-2'
    }));

    await user.click(screen.getByRole('button', { name: /show older entries/i }));
    expect(screen.getByRole('button', { name: /show newest entries only/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(5);
  });
});
