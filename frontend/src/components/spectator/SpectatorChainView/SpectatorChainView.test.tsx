/* Purpose: Verify spectator-chain view loading, pagination, realtime recovery, and retry behavior. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applySpectatorChainUpdate,
  SpectatorChainView
} from './SpectatorChainView';
import type { SpectatorChainRealtimeEvent } from '../../../services/spectatorChain';

const registeredSession = {
  playerType: 'registered_user' as const,
  sessionId: 'session-spectator'
};

describe('SpectatorChainView', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads an available chain snapshot and reveals evidence on demand', async () => {
    const user = userEvent.setup();
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        },
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      ],
      lastEntryIndex: 1,
      matchId: 'match-1',
      snapshotVersion: 1,
      visibilityStatus: 'available' as const
    });
    const loadChainEvidence = vi.fn().mockResolvedValue({
      entryIndex: 1,
      season: '2025-2026',
      teamName: 'Edmonton Oilers'
    });

    render(
      <SpectatorChainView
        loadChainEvidence={loadChainEvidence}
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toHaveTextContent(
      'Full Connection Chain'
    );
    expect(screen.getByTestId('spectator-chain-entry-1')).toHaveTextContent('Most recent');

    await user.click(screen.getByRole('button', { name: /show evidence/i }));

    await waitFor(() => {
      expect(loadChainEvidence).toHaveBeenCalledWith('match-1', 1, registeredSession);
    });
    expect(await screen.findByTestId('spectator-chain-entry-1-evidence')).toHaveTextContent(
      'Edmonton Oilers'
    );

    await user.click(screen.getByRole('button', { name: /hide evidence/i }));
    expect(screen.queryByTestId('spectator-chain-entry-1-evidence')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /show evidence/i }));
    expect(await screen.findByTestId('spectator-chain-entry-1-evidence')).toBeInTheDocument();
    expect(loadChainEvidence).toHaveBeenCalledTimes(1);
  });

  it('renders restricted and single-entry states, and collapses long history until expanded', async () => {
    const user = userEvent.setup();
    const singleEntrySnapshot = {
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      lastEntryIndex: 0,
      matchId: 'match-1',
      snapshotVersion: 0,
      visibilityStatus: 'available' as const
    };
    const restrictedSnapshot = {
      matchId: 'match-1',
      snapshotVersion: 0,
      visibilityStatus: 'restricted_live' as const
    };
    const longHistorySnapshot = {
      entries: Array.from({ length: 51 }, (_, index) => ({
        entryIndex: index,
        playerName: `Player ${index}`
      })),
      lastEntryIndex: 50,
      matchId: 'match-1',
      snapshotVersion: 50,
      visibilityStatus: 'available' as const
    };
    const { rerender } = render(
      <SpectatorChainView
        loadChainSnapshot={() => Promise.resolve(singleEntrySnapshot)}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-single-entry')).toBeInTheDocument();

    rerender(
      <SpectatorChainView
        loadChainSnapshot={() => Promise.resolve(restrictedSnapshot)}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );
    expect(await screen.findByTestId('spectator-chain-restricted')).toHaveTextContent(
      'Chain view unavailable in this match.'
    );

    rerender(
      <SpectatorChainView
        loadChainSnapshot={() => Promise.resolve(longHistorySnapshot)}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );
    expect(await screen.findByTestId('spectator-chain-history-toggle')).toHaveTextContent(
      'Show 1 earlier connections'
    );
    expect(screen.queryByText('Player 0')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('spectator-chain-history-toggle'));
    expect(screen.getByText('Player 0')).toBeInTheDocument();
    await user.click(screen.getByTestId('spectator-chain-history-toggle'));
    expect(screen.queryByText('Player 0')).not.toBeInTheDocument();
  });

  it('renders a provided restricted-mode message from the snapshot payload', async () => {
    render(
      <SpectatorChainView
        loadChainSnapshot={() =>
          Promise.resolve({
            matchId: 'match-1',
            message: 'Spectators can only view the starting player right now.',
            snapshotVersion: 1,
            visibilityStatus: 'restricted_live' as const
          })
        }
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-restricted')).toHaveTextContent(
      'Spectators can only view the starting player right now.'
    );
  });

  it('shows the default evidence error copy when evidence loading fails with a non-error payload', async () => {
    const user = userEvent.setup();
    const loadChainEvidence = vi.fn().mockRejectedValue('offline');

    render(
      <SpectatorChainView
        loadChainEvidence={loadChainEvidence}
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: [
              {
                entryIndex: 0,
                playerName: 'Connor McDavid'
              },
              {
                entryIndex: 1,
                playerName: 'Leon Draisaitl'
              }
            ],
            lastEntryIndex: 1,
            matchId: 'match-1',
            snapshotVersion: 1,
            visibilityStatus: 'available' as const
          })
        }
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show evidence/i }));

    expect(await screen.findByTestId('spectator-chain-entry-1-error')).toHaveTextContent(
      'Unable to load spectator chain evidence.'
    );
    expect(loadChainEvidence).toHaveBeenCalledWith('match-1', 1, registeredSession);
  });

  it('shows the thrown evidence error message when evidence loading rejects with an Error', async () => {
    const user = userEvent.setup();
    const loadChainEvidence = vi.fn().mockRejectedValue(new Error('Evidence lookup timed out.'));

    render(
      <SpectatorChainView
        loadChainEvidence={loadChainEvidence}
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: [
              {
                entryIndex: 0,
                playerName: 'Connor McDavid'
              },
              {
                entryIndex: 1,
                playerName: 'Leon Draisaitl'
              }
            ],
            lastEntryIndex: 1,
            matchId: 'match-1',
            snapshotVersion: 1,
            visibilityStatus: 'available' as const
          })
        }
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show evidence/i }));

    expect(await screen.findByTestId('spectator-chain-entry-1-error')).toHaveTextContent(
      'Evidence lookup timed out.'
    );
  });

  it('retries loading before surfacing a manual retry action and recovers on retry', async () => {
    const user = userEvent.setup();
    const loadChainSnapshot = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network down.'))
      .mockRejectedValueOnce(new Error('Network down.'))
      .mockRejectedValueOnce(new Error('Network down.'))
      .mockRejectedValueOnce(new Error('Network down.'))
      .mockResolvedValue({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      });

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-error')).toHaveTextContent('Network down.');
    expect(loadChainSnapshot).toHaveBeenCalledTimes(4);

    await user.click(screen.getByTestId('spectator-chain-retry-button'));

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    expect(loadChainSnapshot).toHaveBeenCalledTimes(5);
  });

  it('falls back to the default error copy when snapshot loading only throws non-error values', async () => {
    const loadChainSnapshot = vi
      .fn()
      .mockRejectedValueOnce('offline')
      .mockRejectedValueOnce('offline')
      .mockRejectedValueOnce('offline')
      .mockRejectedValueOnce('offline');

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-error')).toHaveTextContent(
      'Unable to load the spectator chain.'
    );
    expect(loadChainSnapshot).toHaveBeenCalledTimes(4);
  });

  it('applies realtime updates, resync-required events, and non-retryable errors safely', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValue({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        lastEntryIndex: 1,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available' as const
      });

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        realtimeClient={{
          subscribe(nextListener) {
            listener = nextListener;
            return () => {
              listener = null;
            };
          }
        }}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();

    await act(async () => {
      listener?.({
        eventType: 'chain.update',
        payload: {
          entry: {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          },
          matchId: 'match-1'
        }
      });
    });

    expect(await screen.findByText('Leon Draisaitl')).toBeInTheDocument();

    await act(async () => {
      listener?.({
        eventType: 'chain.resync_required',
        payload: {
          matchId: 'match-1',
          reason: 'out_of_order_update',
          snapshotVersion: 1
        }
      });
    });

    await waitFor(() => {
      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
    });

    await act(async () => {
      listener?.({
        eventType: 'chain.error',
        payload: {
          errorCode: 'spectator_chain_forbidden',
          matchId: 'match-1',
          message: 'Chain view unavailable in this match.',
          retryable: false
        }
      });
    });

    expect(await screen.findByTestId('spectator-chain-error')).toHaveTextContent(
      'Chain view unavailable in this match.'
    );
  });

  it('resynchronizes after an out-of-order realtime chain update', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValueOnce({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        lastEntryIndex: 1,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available' as const
      });

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        realtimeClient={{
          subscribe(nextListener) {
            listener = nextListener;
            return () => {
              listener = null;
            };
          }
        }}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();

    await act(async () => {
      listener?.({
        eventType: 'chain.update',
        payload: {
          entry: {
            entryIndex: 3,
            playerName: 'Out of order'
          },
          matchId: 'match-1'
        }
      });
    });

    await waitFor(() => {
      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('Leon Draisaitl')).toBeInTheDocument();
  });

  it('handles realtime snapshot, restricted, and retryable error events', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValueOnce({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        lastEntryIndex: 1,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available' as const
      });

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        realtimeClient={{
          subscribe(nextListener) {
            listener = nextListener;
            return () => {
              listener = null;
            };
          }
        }}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();

    await act(async () => {
      listener?.({
        eventType: 'chain.snapshot',
        payload: {
          matchId: 'match-1',
          snapshotVersion: 2,
          visibilityStatus: 'available'
        }
      });
    });

    expect(screen.queryByText('Connor McDavid')).not.toBeInTheDocument();

    await act(async () => {
      listener?.({
        eventType: 'chain.restricted',
        payload: {
          matchId: 'match-1',
          message: 'Live chain is temporarily hidden.',
          visibilityStatus: 'restricted_live'
        }
      });
    });

    expect(await screen.findByTestId('spectator-chain-restricted')).toHaveTextContent(
      'Live chain is temporarily hidden.'
    );

    await act(async () => {
      listener?.({
        eventType: 'chain.error',
        payload: {
          errorCode: 'spectator_chain_temporarily_unavailable',
          matchId: 'match-1',
          message: 'Retrying chain sync.',
          retryable: true
        }
      });
    });

    await waitFor(() => {
      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByTestId('spectator-chain-view')).toHaveTextContent(
      'Leon Draisaitl'
    );
  });

  it('ignores realtime events after the spectator chain view unmounts', async () => {
    let staleListener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      lastEntryIndex: 0,
      matchId: 'match-1',
      snapshotVersion: 0,
      visibilityStatus: 'available' as const
    });

    const { unmount } = render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        realtimeClient={{
          subscribe(nextListener) {
            staleListener = nextListener;
            return () => {};
          }
        }}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    unmount();

    await act(async () => {
      staleListener?.({
        eventType: 'chain.snapshot',
        payload: {
          entries: [
            {
              entryIndex: 0,
              playerName: 'Ignored after unmount'
            }
          ],
          matchId: 'match-1',
          snapshotVersion: 1,
          visibilityStatus: 'available'
        }
      });
    });

    expect(loadChainSnapshot).toHaveBeenCalledTimes(1);
  });

  it('stops evidence state updates after unmount for both success and error responses', async () => {
    const user = userEvent.setup();
    let resolveEvidence: ((value: { entryIndex: number; season: string; teamName: string }) => void) | null =
      null;
    let rejectEvidence: ((reason?: unknown) => void) | null = null;

    const successEvidencePromise = new Promise<{
      entryIndex: number;
      season: string;
      teamName: string;
    }>((resolve) => {
      resolveEvidence = resolve;
    });
    const rejectedEvidencePromise = new Promise<{
      entryIndex: number;
      season: string;
      teamName: string;
    }>((_, reject) => {
      rejectEvidence = reject;
    });

    const loadChainSnapshot = () =>
      Promise.resolve({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        lastEntryIndex: 1,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available' as const
      });

    const successfulRender = render(
      <SpectatorChainView
        loadChainEvidence={vi.fn().mockReturnValue(successEvidencePromise)}
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show evidence/i }));
    successfulRender.unmount();

    await act(async () => {
      resolveEvidence?.({
        entryIndex: 1,
        season: '2025-2026',
        teamName: 'Edmonton Oilers'
      });
      await Promise.resolve();
    });

    const failedRender = render(
      <SpectatorChainView
        loadChainEvidence={vi.fn().mockReturnValue(rejectedEvidencePromise)}
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show evidence/i }));
    failedRender.unmount();

    await act(async () => {
      rejectEvidence?.(new Error('Ignored after unmount.'));
      await Promise.resolve();
    });
  });

  it('skips initial snapshot updates and final retry handling after the spectator chain view unmounts', async () => {
    let resolveSnapshot: ((value: {
      entries: Array<{ entryIndex: number; playerName: string }>;
      lastEntryIndex: number;
      matchId: string;
      snapshotVersion: number;
      visibilityStatus: 'available';
    }) => void) | null = null;

    const successfulRender = render(
      <SpectatorChainView
        loadChainSnapshot={vi.fn().mockReturnValue(
          new Promise((resolve) => {
            resolveSnapshot = resolve;
          })
        )}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    successfulRender.unmount();

    await act(async () => {
      resolveSnapshot?.({
        entries: [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available'
      });
      await Promise.resolve();
    });

    const failingLoadChainSnapshot = vi.fn().mockRejectedValue(new Error('Offline.'));
    const failedRender = render(
      <SpectatorChainView
        loadChainSnapshot={failingLoadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    failedRender.unmount();

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(failingLoadChainSnapshot).toHaveBeenCalledTimes(4);
  });

  it('silently refreshes the chain snapshot on the polling interval when realtime updates are unavailable', async () => {
    vi.useFakeTimers();

    try {
      const loadChainSnapshot = vi
        .fn()
        .mockResolvedValueOnce({
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            }
          ],
          lastEntryIndex: 0,
          matchId: 'match-1',
          snapshotVersion: 0,
          visibilityStatus: 'available' as const
        })
        .mockResolvedValueOnce({
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            },
            {
              entryIndex: 1,
              playerName: 'Leon Draisaitl'
            }
          ],
          lastEntryIndex: 1,
          matchId: 'match-1',
          snapshotVersion: 1,
          visibilityStatus: 'available' as const
        });

      render(
        <SpectatorChainView
          loadChainSnapshot={loadChainSnapshot}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Leon Draisaitl');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores silent polling refresh results after the spectator chain view unmounts', async () => {
    vi.useFakeTimers();

    let resolveSnapshot: ((value: {
      entries: Array<{ entryIndex: number; playerName: string }>;
      lastEntryIndex: number;
      matchId: string;
      snapshotVersion: number;
      visibilityStatus: 'available';
    }) => void) | null = null;

    try {
      const loadChainSnapshot = vi
        .fn()
        .mockResolvedValueOnce({
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            }
          ],
          lastEntryIndex: 0,
          matchId: 'match-1',
          snapshotVersion: 0,
          visibilityStatus: 'available' as const
        })
        .mockReturnValueOnce(
          new Promise((resolve) => {
            resolveSnapshot = resolve;
          })
        );

      const rendered = render(
        <SpectatorChainView
          loadChainSnapshot={loadChainSnapshot}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
      });

      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
      rendered.unmount();

      await act(async () => {
        resolveSnapshot?.({
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            },
            {
              entryIndex: 1,
              playerName: 'Leon Draisaitl'
            }
          ],
          lastEntryIndex: 1,
          matchId: 'match-1',
          snapshotVersion: 1,
          visibilityStatus: 'available'
        });
        await Promise.resolve();
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the last known chain visible when a silent polling refresh fails', async () => {
    vi.useFakeTimers();

    try {
      const loadChainSnapshot = vi
        .fn()
        .mockResolvedValueOnce({
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            }
          ],
          lastEntryIndex: 0,
          matchId: 'match-1',
          snapshotVersion: 0,
          visibilityStatus: 'available' as const
        })
        .mockRejectedValueOnce(new Error('Transient refresh failure.'));

      render(
        <SpectatorChainView
          loadChainSnapshot={loadChainSnapshot}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');
      expect(screen.queryByTestId('spectator-chain-error')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks gaps, invalid entries, and conflicting replays as resync-required when applying direct updates', () => {
    expect(
      applySpectatorChainUpdate(
        [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        {
          entryIndex: 3,
          playerName: 'Leon Draisaitl'
        }
      ).shouldResync
    ).toBe(true);

    const sparseEntries = Array.from({ length: 2 }) as Array<{
      entryIndex: number;
      playerName: string;
    }>;
    sparseEntries[0] = {
      entryIndex: 0,
      playerName: 'Connor McDavid'
    };

    expect(
      applySpectatorChainUpdate(sparseEntries, {
        entryIndex: 1,
        playerName: 'Leon Draisaitl'
      }).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate(
        [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        {
          entryIndex: -1,
          playerName: 'Invalid entry'
        }
      ).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate(
        [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      )
    ).toEqual({
      nextEntries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        },
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      ],
      shouldResync: false
    });

    expect(
      applySpectatorChainUpdate(
        [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          },
          {
            entryIndex: 1,
            playerName: 'Leon Draisaitl'
          }
        ],
        {
          entryIndex: 1,
          playerName: 'Zach Hyman'
        }
      ).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate(
        [
          {
            entryIndex: 0,
            playerName: 'Connor McDavid'
          }
        ],
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      )
    ).toEqual({
      nextEntries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        },
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      ],
      shouldResync: false
    });
  });
});
