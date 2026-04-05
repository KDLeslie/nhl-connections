/* Purpose: Verify spectator-chain view reuses the multiplayer chain rows, including inline evidence bundles. */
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

function buildEntry(entryIndex: number, playerName: string, playerId = `${8478400 + entryIndex}`) {
  return {
    entryIndex,
    playerId,
    playerName
  };
}

describe('SpectatorChainView', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the same multiplayer chain rows and inline evidence spectators should see', async () => {
    const loadChainSnapshot = vi.fn().mockResolvedValue({
      entries: [
        buildEntry(0, 'Connor McDavid', '8478402'),
        {
          ...buildEntry(1, 'Leon Draisaitl', '8477934'),
          explanationDetail: {
            supportingRecords: [
              {
                explanationText: 'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
                gameType: 'regular_season',
                isPrimary: true,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Edmonton Oilers',
                teamId: 'EDM'
              },
              {
                explanationText: 'Connection accepted: both players were teammates on Team Canada during the 2025-2026 playoff.',
                gameType: 'playoff',
                isPrimary: false,
                seasonLabel: '2025-2026',
                teamDisplayName: 'Team Canada',
                teamId: 'CAN'
              }
            ],
            transparencyWarning: null
          },
          validationDetail: {
            gameType: 'regular_season',
            seasonRange: '2025-2026',
            source: 'connection_metadata',
            teamName: 'Edmonton Oilers'
          },
          validationDetailId: 'submission-1'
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
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toHaveTextContent(
      'Full Connection Chain'
    );
    expect(screen.getByTestId('chain-panel-read-only')).toHaveTextContent(/read-only spectator view/i);
    expect(screen.getByText('Connor McDavid')).toBeInTheDocument();
    expect(screen.getByText('Leon Draisaitl')).toBeInTheDocument();
    expect(screen.getByTestId('chain-entry-newest-badge')).toHaveTextContent('Newest');
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent(
      'Edmonton Oilers'
    );
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent('2025-2026');
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent('Team Canada');
  });

  it('falls back to the shared unavailable-connection copy when the spectator snapshot has no connection detail', async () => {
    render(
      <SpectatorChainView
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: [
              buildEntry(0, 'Connor McDavid', '8478402'),
              buildEntry(1, 'Leon Draisaitl', '8477934')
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
    expect(screen.getByTestId('chain-entry-connection-unavailable')).toHaveTextContent(
      'Connection details unavailable.'
    );
  });

  it('renders restricted and single-entry states, and collapses long history until expanded', async () => {
    const user = userEvent.setup();
    const singleEntrySnapshot = {
      entries: [buildEntry(0, 'Connor McDavid', '8478402')],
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
      entries: Array.from({ length: 51 }, (_, index) => buildEntry(index, `Player ${index}`)),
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

    expect(await screen.findByRole('button', { name: /show older entries \(1 hidden\)/i })).toBeInTheDocument();
    expect(screen.queryByText('Player 0')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show older entries \(1 hidden\)/i }));
    expect(screen.getByText('Player 0')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show newest entries only/i }));
    expect(screen.queryByText('Player 0')).not.toBeInTheDocument();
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
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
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

  it('treats non-array snapshot entries as an empty chain list', async () => {
    render(
      <SpectatorChainView
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: null as unknown as Array<ReturnType<typeof buildEntry>>,
            matchId: 'match-1',
            snapshotVersion: 0,
            visibilityStatus: 'available' as const
          })
        }
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();
    expect(screen.getByText('No chain entries available.')).toBeInTheDocument();
  });

  it('falls back to the default error message when snapshot retries fail with non-Error values', async () => {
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

  it('hydrates valid realtime updates into the shared chain UI and resyncs out-of-order updates', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValueOnce({
        entries: [
          buildEntry(0, 'Connor McDavid', '8478402'),
          {
            ...buildEntry(1, 'Leon Draisaitl', '8477934'),
            explanationDetail: {
              supportingRecords: [
                {
                  explanationText: null,
                  gameType: 'regular_season',
                  isPrimary: true,
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: 'EDM'
                }
              ],
              transparencyWarning: null
            }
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
            ...buildEntry(1, 'Leon Draisaitl', '8477934'),
            explanationDetail: {
              supportingRecords: [
                {
                  explanationText: null,
                  gameType: 'regular_season',
                  isPrimary: true,
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: 'EDM'
                }
              ],
              transparencyWarning: null
            }
          },
          matchId: 'match-1'
        }
      });
    });

    expect(await screen.findByText('Leon Draisaitl')).toBeInTheDocument();
    expect(screen.getByTestId('chain-entry-connection-bundle')).toHaveTextContent(
      'Edmonton Oilers'
    );

    await act(async () => {
      listener?.({
        eventType: 'chain.update',
        payload: {
          entry: buildEntry(3, 'Out of order', '8479999'),
          matchId: 'match-1'
        }
      });
    });

    await waitFor(() => {
      expect(loadChainSnapshot).toHaveBeenCalledTimes(2);
    });
  });

  it('silently refreshes the chain snapshot on the polling interval when realtime updates are unavailable', async () => {
    vi.useFakeTimers();

    try {
      const loadChainSnapshot = vi
        .fn()
        .mockResolvedValueOnce({
          entries: [buildEntry(0, 'Connor McDavid', '8478402')],
          lastEntryIndex: 0,
          matchId: 'match-1',
          snapshotVersion: 0,
          visibilityStatus: 'available' as const
        })
        .mockResolvedValueOnce({
          entries: [
            buildEntry(0, 'Connor McDavid', '8478402'),
            {
              ...buildEntry(1, 'Leon Draisaitl', '8477934'),
              explanationDetail: {
                supportingRecords: [
                  {
                    explanationText: null,
                    gameType: 'regular_season',
                    isPrimary: true,
                    seasonLabel: '2025-2026',
                    teamDisplayName: 'Edmonton Oilers',
                    teamId: 'EDM'
                  }
                ],
                transparencyWarning: null
              }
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

  it('keeps the previous chain visible when a silent polling refresh fails', async () => {
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockRejectedValueOnce(new Error('silent refresh failed'));

    render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={25}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

    await waitFor(() => {
      expect(loadChainSnapshot.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');
    expect(screen.queryByTestId('spectator-chain-error')).not.toBeInTheDocument();
  });

  it('ignores realtime events after unmount to preserve the mounted guard branch', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;

    const { unmount } = render(
      <SpectatorChainView
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: [buildEntry(0, 'Connor McDavid', '8478402')],
            lastEntryIndex: 0,
            matchId: 'match-1',
            snapshotVersion: 0,
            visibilityStatus: 'available' as const
          })
        }
        matchId="match-1"
        realtimeClient={{
          subscribe(nextListener) {
            listener = nextListener;
            return () => {
              // Keep the reference so this test can verify post-unmount early-return logic.
            };
          }
        }}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toBeInTheDocument();

    unmount();

    await act(async () => {
      listener?.({
        eventType: 'chain.update',
        payload: {
          entry: buildEntry(1, 'Ignored after unmount', '8477934'),
          matchId: 'match-1'
        }
      });
    });

    expect(screen.queryByText('Ignored after unmount')).not.toBeInTheDocument();
  });

  it('ignores initial snapshot resolution after unmount during retry-loading', async () => {
    let resolveInitialLoad: ((value: {
      entries: Array<{ entryIndex: number; playerId: string; playerName: string }>;
      lastEntryIndex: number;
      matchId: string;
      snapshotVersion: number;
      visibilityStatus: 'available';
    }) => void) | null = null;

    const loadChainSnapshot = vi.fn().mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveInitialLoad = resolve;
        })
    );

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(screen.getByTestId('spectator-chain-loading')).toBeInTheDocument();
    unmount();

    await act(async () => {
      resolveInitialLoad?.({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available'
      });
      await Promise.resolve();
    });

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('stops retry error transitions when retries finish after unmount', async () => {
    vi.useFakeTimers();

    try {
      let attempt = 0;
      const loadChainSnapshot = vi.fn().mockImplementation(
        () =>
          new Promise((_, reject) => {
            window.setTimeout(() => {
              attempt += 1;
              reject(new Error(`retry-failure-${attempt}`));
            }, 5);
          })
      );

      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { unmount } = render(
        <SpectatorChainView
          loadChainSnapshot={loadChainSnapshot}
          matchId="match-1"
          pollIntervalMilliseconds={100000}
          sessionContext={registeredSession}
        />
      );

      expect(screen.getByTestId('spectator-chain-loading')).toBeInTheDocument();
      unmount();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(loadChainSnapshot).toHaveBeenCalledTimes(4);
      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores silent polling refresh results that resolve after unmount', async () => {
    let resolveSecondLoad: ((value: {
      entries: Array<{ entryIndex: number; playerId: string; playerName: string }>;
      lastEntryIndex: number;
      matchId: string;
      snapshotVersion: number;
      visibilityStatus: 'available';
    }) => void) | null = null;

    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecondLoad = resolve;
          })
      );

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(
      <SpectatorChainView
        loadChainSnapshot={loadChainSnapshot}
        matchId="match-1"
        pollIntervalMilliseconds={10}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

    await waitFor(() => {
      expect(loadChainSnapshot.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    unmount();

    await act(async () => {
      resolveSecondLoad?.({
        entries: [
          buildEntry(0, 'Connor McDavid', '8478402'),
          buildEntry(1, 'Leon Draisaitl', '8477934')
        ],
        lastEntryIndex: 1,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available'
      });
      await Promise.resolve();
    });

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('marks gaps, invalid entries, and conflicting replays as resync-required when applying direct updates', () => {
    expect(
      applySpectatorChainUpdate([buildEntry(0, 'Connor McDavid', '8478402')], buildEntry(3, 'Leon Draisaitl', '8477934')).shouldResync
    ).toBe(true);

    const sparseEntries = Array.from({ length: 2 }) as Array<{
      entryIndex: number;
      playerId?: string;
      playerName: string;
    }>;
    sparseEntries[0] = buildEntry(0, 'Connor McDavid', '8478402');

    expect(
      applySpectatorChainUpdate(sparseEntries, buildEntry(1, 'Leon Draisaitl', '8477934')).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate([buildEntry(0, 'Connor McDavid', '8478402')], {
        entryIndex: -1,
        playerId: '8477934',
        playerName: 'Invalid entry'
      }).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate(
        [buildEntry(0, 'Connor McDavid', '8478402'), buildEntry(1, 'Leon Draisaitl', '8477934')],
        buildEntry(1, 'Leon Draisaitl', '8477934')
      )
    ).toEqual({
      nextEntries: [buildEntry(0, 'Connor McDavid', '8478402'), buildEntry(1, 'Leon Draisaitl', '8477934')],
      shouldResync: false
    });

    expect(
      applySpectatorChainUpdate(
        [buildEntry(0, 'Connor McDavid', '8478402'), buildEntry(1, 'Leon Draisaitl', '8477934')],
        buildEntry(1, 'Zach Hyman', '8478403')
      ).shouldResync
    ).toBe(true);

    expect(
      applySpectatorChainUpdate([buildEntry(0, 'Connor McDavid', '8478402')], buildEntry(1, 'Leon Draisaitl', '8477934'))
    ).toEqual({
      nextEntries: [buildEntry(0, 'Connor McDavid', '8478402'), buildEntry(1, 'Leon Draisaitl', '8477934')],
      shouldResync: false
    });
  });

  it('handles resync-required and chain-error realtime events using retryable and terminal paths', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;
    const loadChainSnapshot = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 0,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 1,
        visibilityStatus: 'available' as const
      })
      .mockResolvedValueOnce({
        entries: [buildEntry(0, 'Connor McDavid', '8478402')],
        lastEntryIndex: 0,
        matchId: 'match-1',
        snapshotVersion: 2,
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
        eventType: 'chain.resync_required',
        payload: {
          matchId: 'match-1',
          reason: 'version_mismatch'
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
          errorCode: 'CHAIN_TEMPORARY',
          matchId: 'match-1',
          message: 'Retry this error',
          retryable: true
        }
      });
    });

    await waitFor(() => {
      expect(loadChainSnapshot).toHaveBeenCalledTimes(3);
    });

    await act(async () => {
      listener?.({
        eventType: 'chain.error',
        payload: {
          errorCode: 'CHAIN_UNAVAILABLE',
          matchId: 'match-1',
          message: 'Terminal spectator error',
          retryable: false
        }
      });
    });

    expect(await screen.findByTestId('spectator-chain-error')).toHaveTextContent(
      'Terminal spectator error'
    );
  });

  it('applies realtime snapshots and restricted updates from the spectator channel', async () => {
    let listener: ((event: SpectatorChainRealtimeEvent) => void) | null = null;

    render(
      <SpectatorChainView
        loadChainSnapshot={() =>
          Promise.resolve({
            entries: [buildEntry(0, 'Connor McDavid', '8478402')],
            lastEntryIndex: 0,
            matchId: 'match-1',
            snapshotVersion: 0,
            visibilityStatus: 'available' as const
          })
        }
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
          entries: [buildEntry(0, 'Connor McDavid', '8478402')],
          lastEntryIndex: 0,
          matchId: 'match-1',
          snapshotVersion: 1,
          visibilityStatus: 'available' as const
        }
      });
    });

    expect(screen.getByTestId('spectator-chain-view')).toHaveTextContent('Connor McDavid');

    await act(async () => {
      listener?.({
        eventType: 'chain.restricted',
        payload: {
          matchId: 'match-1',
          message: 'Restricted live spectator view.',
          visibilityStatus: 'restricted_live'
        }
      });
    });

    expect(await screen.findByTestId('spectator-chain-restricted')).toHaveTextContent(
      'Restricted live spectator view.'
    );
  });
});
