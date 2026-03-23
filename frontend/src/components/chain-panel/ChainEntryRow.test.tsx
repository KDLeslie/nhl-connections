/* Purpose: Verify chain row newest emphasis, submitter labels, and detail action callbacks. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChainEntryRow } from './ChainEntryRow';

const baseEntry = {
  displayName: 'Connor McDavid',
  entryId: 'chain-entry-0',
  orderIndex: 0,
  playerId: '8478402',
  submittedAt: '2026-03-20T18:00:00.000Z',
  submittedByParticipantId: 'participant-1',
  validationDetail: null,
  validationDetailId: null
};

describe('ChainEntryRow', () => {
  it('renders newest badge and triggers detail callback when present', async () => {
    const user = userEvent.setup();
    const onShowDetail = vi.fn();

    render(
      <ChainEntryRow
        entry={baseEntry}
        isNewest={true}
        onShowDetail={onShowDetail}
      />
    );

    expect(screen.getByTestId('chain-entry-newest-badge')).toHaveTextContent('Newest');
    expect(screen.getByTestId('chain-entry-submitter')).toHaveTextContent('participant-1');

    await user.click(screen.getByRole('button', { name: /view details/i }));
    expect(onShowDetail).toHaveBeenCalledWith(baseEntry);
  });

  it('omits newest badge and detail button when not newest or callback is missing', () => {
    render(
      <ChainEntryRow
        entry={{
          ...baseEntry,
          submittedByParticipantId: null
        }}
        isNewest={false}
      />
    );

    expect(screen.queryByTestId('chain-entry-newest-badge')).not.toBeInTheDocument();
    expect(screen.getByTestId('chain-entry-submitter')).toHaveTextContent('unknown participant');
    expect(screen.queryByRole('button', { name: /view details/i })).not.toBeInTheDocument();
  });
});
