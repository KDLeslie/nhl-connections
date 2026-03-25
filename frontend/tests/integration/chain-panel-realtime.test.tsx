/* Purpose: Verify ChainPanel stays synchronized across clients and supports long-chain resync recovery workflows. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChainPanel } from '../../src/components/chain-panel/ChainPanel';
import { createChainRealtimeClient } from '../../src/services/chain/chainRealtime';

function createSnapshot(matchId: string, version: number, entryCount: number) {
  return {
    entries: Array.from({ length: entryCount }, (_, orderIndex) => ({
      displayName: `Player ${orderIndex}`,
      entryId: `chain-entry-${orderIndex}`,
      explanationDetail: orderIndex === 0
        ? null
        : {
            supportingRecords: [
              {
                explanationText:
                  `Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season. (${orderIndex})`,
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
    })),
    lastUpdatedAt: '2026-03-20T18:00:00.000Z',
    matchId,
    version
  };
}

describe('ChainPanel realtime integration', () => {
  it('appends new entries to all connected chain panels without manual refresh', async () => {
    const realtimeClient = createChainRealtimeClient();
    const snapshotLoader = vi.fn().mockResolvedValue({
      chain: createSnapshot('match-live-09', 1, 2),
      kind: 'success' as const
    });

    render(
      <>
        <ChainPanel
          matchId="match-live-09"
          participantId="participant-a"
          realtimeClient={realtimeClient}
          sessionContext={{
            playerType: 'registered_user',
            sessionId: 'session-a'
          }}
          snapshotLoader={snapshotLoader}
        />
        <ChainPanel
          matchId="match-live-09"
          participantId="participant-b"
          realtimeClient={realtimeClient}
          sessionContext={{
            playerType: 'registered_user',
            sessionId: 'session-b'
          }}
          snapshotLoader={snapshotLoader}
        />
      </>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Player 1')).toHaveLength(2);
    });

    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.updated',
        payload: createSnapshot('match-live-09', 2, 3)
      });
    });

    await waitFor(() => {
      expect(screen.getAllByText('Player 2')).toHaveLength(2);
    });
    expect(screen.getAllByTestId('chain-entry-newest-badge')).toHaveLength(2);
    expect(screen.getAllByTestId('chain-entry-connection-bundle')).toHaveLength(4);
  });

  it('supports long-chain collapse, resync-required refresh, and retry after resync failure', async () => {
    const user = userEvent.setup();
    const realtimeClient = createChainRealtimeClient();
    let latestSnapshot = createSnapshot('match-long-09', 1, 55);
    const snapshotLoader = vi.fn().mockImplementation(async () => ({
      chain: latestSnapshot,
      kind: 'success' as const
    }));

    render(
      <ChainPanel
        matchId="match-long-09"
        participantId="participant-a"
        realtimeClient={realtimeClient}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-a'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(50);
    });
    expect(screen.getByRole('button', { name: /show older entries/i })).toBeInTheDocument();

    latestSnapshot = createSnapshot('match-long-09', 2, 56);
    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.resync_required',
        payload: {
          matchId: 'match-long-09',
          reason: 'stale'
        }
      });
    });

    await waitFor(() => {
      expect(snapshotLoader).toHaveBeenCalledTimes(2);
    });

    await user.click(screen.getByRole('button', { name: /show older entries/i }));
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(56);

    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.resync_failed',
        payload: {
          error: 'resync timeout',
          matchId: 'match-long-09'
        }
      });
    });

    expect(screen.getByTestId('chain-panel-error')).toHaveTextContent(/resync timeout/i);
    await user.click(screen.getByRole('button', { name: /^retry$/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('chain-panel-error')).not.toBeInTheDocument();
    });
  });
});
