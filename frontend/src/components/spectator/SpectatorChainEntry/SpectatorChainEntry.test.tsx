/* Purpose: Verify spectator-chain entries highlight the latest link and reveal evidence states safely. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SpectatorChainEntry } from './SpectatorChainEntry';

describe('SpectatorChainEntry', () => {
  it('renders the starting-player state without an evidence toggle', () => {
    render(
      <SpectatorChainEntry
        entry={{
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }}
      />
    );

    expect(screen.getByTestId('spectator-chain-entry-0')).toHaveTextContent('Starting player');
    expect(screen.queryByRole('button', { name: /show evidence/i })).not.toBeInTheDocument();
  });

  it('renders most-recent styling and loaded evidence details', () => {
    render(
      <SpectatorChainEntry
        entry={{
          createdAt: '2026-03-24T21:00:00.000Z',
          entryIndex: 2,
          playerName: 'Leon Draisaitl'
        }}
        evidence={{
          entryIndex: 2,
          season: '2025-2026',
          teamName: 'Edmonton Oilers'
        }}
        evidenceStatus="ready"
        isExpanded
        isMostRecent
        onToggleEvidence={() => {}}
      />
    );

    expect(screen.getByTestId('spectator-chain-entry-2')).toHaveTextContent('Most recent');
    expect(screen.getByTestId('spectator-chain-entry-2')).toHaveTextContent(
      '2026-03-24T21:00:00.000Z'
    );
    expect(screen.getByTestId('spectator-chain-entry-2-evidence')).toHaveTextContent(
      'Edmonton Oilers'
    );
    expect(screen.getByRole('button', { name: /hide evidence/i })).toBeInTheDocument();
  });

  it('renders loading and error evidence states and forwards toggle events', async () => {
    const user = userEvent.setup();
    const onToggleEvidence = vi.fn();
    const { rerender } = render(
      <SpectatorChainEntry
        entry={{
          entryIndex: 1,
          playerName: 'Zach Hyman'
        }}
        evidenceStatus="loading"
        isExpanded
        onToggleEvidence={onToggleEvidence}
      />
    );

    expect(screen.getByTestId('spectator-chain-entry-1-loading')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /hide evidence/i }));
    expect(onToggleEvidence).toHaveBeenCalledWith(1);

    rerender(
      <SpectatorChainEntry
        entry={{
          entryIndex: 1,
          playerName: 'Zach Hyman'
        }}
        evidenceErrorMessage="Evidence is temporarily unavailable."
        evidenceStatus="error"
        isExpanded
        onToggleEvidence={onToggleEvidence}
      />
    );

    expect(screen.getByTestId('spectator-chain-entry-1-error')).toHaveTextContent(
      /temporarily unavailable/i
    );
  });

  it('shows the collapsed evidence toggle label before expansion', () => {
    render(
      <SpectatorChainEntry
        entry={{
          entryIndex: 1,
          playerName: 'Zach Hyman'
        }}
        isExpanded={false}
        onToggleEvidence={() => {}}
      />
    );

    expect(screen.getByRole('button', { name: /show evidence/i })).toBeInTheDocument();
  });
});

