/* Purpose: Verify ChainPanel snapshot loading, realtime updates, resync retry errors, and spectator read-only behavior. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createChainRealtimeClient } from '../../services/chain/chainRealtime';
import { ChainPanel } from './ChainPanel';

function createSnapshot(version: number, entryCount = 1) {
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
      validationDetail: orderIndex === entryCount - 1
        ? {
            gameType: 'regular_season' as const,
            seasonRange: '2025-2026',
            source: 'connection_metadata',
            teamName: 'Edmonton Oilers'
          }
        : null,
      validationDetailId: orderIndex === entryCount - 1 ? `detail-${orderIndex}` : null
    })),
    lastUpdatedAt: '2026-03-20T18:00:00.000Z',
    matchId: 'match-09',
    version
  };
}

describe('ChainPanel', () => {
  it('loads snapshots, renders spectator read-only text, and shows inline explanation bundles', async () => {
    const snapshotLoader = vi.fn().mockResolvedValue({
      chain: createSnapshot(1, 2),
      kind: 'success' as const
    });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        participantRole="spectator"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    expect(screen.getByText(/loading chain history/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('chain-panel-read-only')).toHaveTextContent(/read-only/i);
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(2);
    });
    expect(screen.queryByText(/view details/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent('Edmonton Oilers');
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent('2025-2026');
  });

  it('shows error and allows retry after initial load failure', async () => {
    const user = userEvent.setup();
    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        errorCode: 'chain_snapshot_not_found' as const,
        kind: 'not_found' as const,
        message: 'No chain snapshot exists for this match.'
      })
      .mockResolvedValueOnce({
        chain: createSnapshot(2, 1),
        kind: 'success' as const
      });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('chain-panel-error')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^retry$/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('chain-panel-error')).not.toBeInTheDocument();
    });
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);
  });

  it('renders resyncing status copy when the view state is in resyncing mode', async () => {
    const snapshotLoader = vi.fn().mockImplementation(() => new Promise(() => {}));

    render(
      <ChainPanel
        initialState={{
          chain: createSnapshot(0, 0),
          collapseThreshold: 50,
          errorMessage: null,
          resyncStatus: 'resyncing'
        }}
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    expect(screen.getByRole('heading', { name: /chain history/i })).toBeInTheDocument();
    expect(screen.getByTestId('chain-panel-resyncing')).toHaveTextContent('Resyncing chain history...');
  });

  it('omits the chain history heading when showHeading is disabled', async () => {
    const snapshotLoader = vi.fn().mockResolvedValue({
      chain: createSnapshot(1, 1),
      kind: 'success' as const
    });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        showHeading={false}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);
    });
    expect(screen.queryByRole('heading', { name: /chain history/i })).not.toBeInTheDocument();
  });

  it('shows a generic error when the initial snapshot request throws', async () => {
    const snapshotLoader = vi.fn().mockRejectedValue(new Error('network offline'));

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('chain-panel-error')).toHaveTextContent('Unable to load chain history.');
    });
  });

  it('ignores stale initial snapshot results after unmount', async () => {
    let resolveSnapshot: ((value: unknown) => void) | null = null;
    const snapshotLoader = vi.fn().mockImplementation(
      () => new Promise((resolve) => {
        resolveSnapshot = resolve;
      })
    );

    const { unmount } = render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    unmount();

    await act(async () => {
      resolveSnapshot?.({
        chain: createSnapshot(2, 1),
        kind: 'success'
      });
    });

    expect(snapshotLoader).toHaveBeenCalledTimes(1);
  });

  it('ignores initial snapshot failures that arrive after unmount', async () => {
    let rejectSnapshot: ((reason?: unknown) => void) | null = null;
    const snapshotLoader = vi.fn().mockImplementation(
      () => new Promise((_resolve, reject) => {
        rejectSnapshot = reject;
      })
    );

    const { unmount } = render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    unmount();

    await act(async () => {
      rejectSnapshot?.(new Error('late failure'));
    });

    expect(snapshotLoader).toHaveBeenCalledTimes(1);
  });

  it('reloads the chain snapshot when refreshToken changes', async () => {
    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        chain: createSnapshot(1, 1),
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        chain: createSnapshot(2, 2),
        kind: 'success' as const
      });

    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-1'
    };
    const { rerender } = render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        refreshToken="initial"
        sessionContext={sessionContext}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(snapshotLoader).toHaveBeenCalledTimes(1);
    });

    rerender(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        refreshToken="after-turn"
        sessionContext={sessionContext}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(snapshotLoader).toHaveBeenCalledTimes(2);
    });
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(2);
  });

  it('handles realtime updates, mismatch-triggered resync, and realtime failure messaging', async () => {
    const realtimeClient = createChainRealtimeClient();
    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        chain: createSnapshot(1, 1),
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        chain: createSnapshot(4, 4),
        kind: 'success' as const
      });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        realtimeClient={realtimeClient}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);
    });

    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.updated',
        payload: createSnapshot(3, 3)
      });
    });

    await waitFor(() => {
      expect(snapshotLoader).toHaveBeenCalledTimes(2);
    });
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(4);

    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.resync_failed',
        payload: {
          error: 'Snapshot request timed out.',
          matchId: 'match-09'
        }
      });
    });

    expect(screen.getByTestId('chain-panel-error')).toHaveTextContent(/timed out/i);

    await act(async () => {
      realtimeClient.publish({
        eventType: 'chain.updated',
        payload: {
          ...createSnapshot(9, 5),
          matchId: 'other-match'
        }
      });
    });

    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(4);
  });

  it('updates chain entries through stale polling when realtime events are not delivered', async () => {
    vi.useRealTimers();
    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        chain: createSnapshot(1, 1),
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        chain: createSnapshot(1, 1),
        kind: 'success' as const
      })
      .mockResolvedValue({
        chain: createSnapshot(2, 2),
        kind: 'success' as const
      });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);
    });

    await act(async () => {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 3300);
      });
    });

    await waitFor(() => {
      expect(snapshotLoader).toHaveBeenCalledTimes(3);
      expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(2);
    });
  }, 10000);

  it('applies stale refreshes when snapshot metadata matches but entry ids differ', async () => {
    vi.useFakeTimers();

    const initialSnapshot = createSnapshot(1, 1);
    const mismatchedEntrySnapshot = {
      ...createSnapshot(1, 1),
      entries: [
        {
          ...createSnapshot(1, 1).entries[0],
          displayName: 'Replacement Player',
          entryId: 'chain-entry-replacement'
        }
      ]
    };

    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        chain: initialSnapshot,
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        chain: mismatchedEntrySnapshot,
        kind: 'success' as const
      });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText('Player 0')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(snapshotLoader).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Replacement Player')).toBeInTheDocument();
  });

  it('skips overlapping stale refreshes and ignores non-success stale refresh results', async () => {
    vi.useFakeTimers();
    let resolveStaleRefresh: ((value: unknown) => void) | null = null;

    const snapshotLoader = vi.fn()
      .mockResolvedValueOnce({
        chain: createSnapshot(1, 1),
        kind: 'success' as const
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStaleRefresh = resolve;
          })
      )
      .mockResolvedValue({
        chain: createSnapshot(2, 2),
        kind: 'success' as const
      });

    render(
      <ChainPanel
        matchId="match-09"
        participantId="participant-1"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        snapshotLoader={snapshotLoader}
      />
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(snapshotLoader).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(snapshotLoader).toHaveBeenCalledTimes(2);

    await act(async () => {
      resolveStaleRefresh?.({
        errorCode: 'chain_snapshot_not_found',
        kind: 'not_found',
        message: 'No chain snapshot exists for this match.'
      });
      await Promise.resolve();
    });

    expect(screen.getAllByTestId('chain-entry-row')).toHaveLength(1);
    expect(screen.queryByTestId('chain-panel-error')).not.toBeInTheDocument();
  });
});
