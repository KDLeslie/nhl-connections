/* Purpose: Verify spectator powerup activity loads history/review records and alerts on newly visible items. */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpectatorPowerupFeed } from './SpectatorPowerupFeed';

const registeredSession = {
  playerType: 'registered_user' as const,
  sessionId: 'session-spectator'
};

function buildFeed(overrides: Partial<Awaited<ReturnType<typeof import('../../../services/spectatorChain').getSpectatorPowerupFeed>>> = {}) {
  return {
    feedbackHistory: [],
    matchId: 'match-1',
    opponentUsageReviewRecords: [],
    ...overrides
  };
}

describe('SpectatorPowerupFeed', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders spectator-visible feedback history and opponent review records', async () => {
    render(
      <SpectatorPowerupFeed
        loadPowerupFeed={() =>
          Promise.resolve(
            buildFeed({
              feedbackHistory: [
                {
                  feedbackOutcomeId: 'feedback-1',
                  historyEntryId: 'history-1',
                  historySummary: 'Double Down applied successfully.',
                  initiatingParticipantId: 'participant-1',
                  matchId: 'match-1',
                  outcomeType: 'full_effect',
                  powerupId: 'double_down',
                  recordedAt: '2026-04-04T10:00:00.000Z'
                }
              ],
              opponentUsageReviewRecords: [
                {
                  authoritativeStateVersion: 2,
                  initiatingParticipantId: 'participant-2',
                  powerupId: 'steal',
                  recordedAt: '2026-04-04T10:00:01.000Z',
                  reviewRecordId: 'review-1',
                  reviewSummary: 'Opponent used Steal.',
                  sequenceNumber: 1,
                  usageOutcomeId: 'usage-1'
                }
              ]
            })
          )
        }
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByTestId('spectator-powerup-feed')).toHaveTextContent(
      'Live Powerup Activity'
    );
    expect(await screen.findByTestId('powerup-history-panel')).toHaveTextContent(
      'Double Down applied successfully.'
    );
    expect(await screen.findByTestId('opponent-powerup-summary')).toHaveTextContent(
      'Opponent used Steal.'
    );
  });

  it('raises a transient alert when polling discovers a new spectator-visible powerup item', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-2',
                historyEntryId: 'history-2',
                historySummary: 'List Teams applied successfully.',
                initiatingParticipantDisplayName: 'HostUser',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'list_teams',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-feed')).toBeInTheDocument();
      expect(screen.queryByTestId('spectator-powerup-transient-alert')).not.toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'HostUser used List Teams'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'List Teams applied successfully.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('formats skip powerup alerts with the spectator-facing label', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-skip',
                historyEntryId: 'history-skip',
                historySummary: 'Skip applied successfully.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'skip',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-1 used Skip'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Skip applied successfully.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('replaces a pending transient alert and clears it after the timeout expires', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-3',
                historyEntryId: 'history-3',
                historySummary: 'Double Down applied successfully.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'double_down',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ]
          })
        )
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-4',
                historyEntryId: 'history-4',
                historySummary: 'Block applied successfully.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'block',
                recordedAt: '2026-04-04T10:05:01.000Z'
              }
            ]
          })
        );

      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-1 used Double Down'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-1 used Block'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
        await Promise.resolve();
      });

      expect(screen.queryByTestId('spectator-powerup-transient-alert')).not.toBeInTheDocument();

      clearTimeoutSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefers the newest opponent review alert and falls back to unknown-player labels and additional powerup names', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-older',
                historyEntryId: 'history-older',
                historySummary: 'Add Time restored the full timer.',
                initiatingParticipantDisplayName: '   ',
                initiatingParticipantId: '',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'add_time',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ],
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 3,
                initiatingParticipantDisplayName: '',
                initiatingParticipantId: '',
                powerupId: 'speed_up',
                recordedAt: '2026-04-04T10:05:01.000Z',
                reviewRecordId: 'review-newer',
                reviewSummary: 'Opponent accelerated the turn timer.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-newer'
              }
            ]
          })
        )
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-add-time',
                historyEntryId: 'history-add-time',
                historySummary: 'Add Time restored the full timer.',
                initiatingParticipantDisplayName: '   ',
                initiatingParticipantId: '',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'add_time',
                recordedAt: '2026-04-04T10:05:02.000Z'
              }
            ],
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 3,
                initiatingParticipantDisplayName: '',
                initiatingParticipantId: '',
                powerupId: 'speed_up',
                recordedAt: '2026-04-04T10:05:01.000Z',
                reviewRecordId: 'review-newer',
                reviewSummary: 'Opponent accelerated the turn timer.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-newer'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Unknown player used Speed Up'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Opponent accelerated the turn timer.'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Unknown player used Add Time'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Add Time restored the full timer.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores a resolved feed update after unmount', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            window.setTimeout(() => {
              resolve(buildFeed({
                feedbackHistory: [
                  {
                    feedbackOutcomeId: 'feedback-5',
                    historyEntryId: 'history-5',
                    historySummary: 'Steal applied successfully.',
                    initiatingParticipantId: 'participant-1',
                    matchId: 'match-1',
                    outcomeType: 'full_effect',
                    powerupId: 'steal',
                    recordedAt: '2026-04-04T10:05:02.000Z'
                  }
                ]
              }));
            }, 10);
          })
      );

      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { unmount } = render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={100000}
          sessionContext={registeredSession}
        />
      );

      unmount();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20);
      });

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the last alert visible when a later refresh returns an empty feed', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 3,
                initiatingParticipantDisplayName: 'RivalUser',
                initiatingParticipantId: 'participant-2',
                powerupId: 'steal',
                recordedAt: '2026-04-04T10:05:01.000Z',
                reviewRecordId: 'review-2',
                reviewSummary: 'Opponent used Steal.',
                sequenceNumber: 1,
                usageOutcomeId: 'usage-2'
              }
            ]
          })
        )
        .mockResolvedValueOnce(buildFeed());

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'RivalUser used Steal'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'RivalUser used Steal'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
        await Promise.resolve();
      });

      expect(screen.queryByTestId('spectator-powerup-transient-alert')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefers the newest source when both feedback and opponent records are present in the same refresh', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-dual-1',
                historyEntryId: 'history-dual-1',
                historySummary: 'Feedback newer item.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'list_teams',
                recordedAt: '2026-04-04T10:05:02.000Z'
              }
            ],
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 1,
                initiatingParticipantId: 'participant-2',
                powerupId: 'steal',
                recordedAt: '2026-04-04T10:05:01.000Z',
                reviewRecordId: 'review-dual-1',
                reviewSummary: 'Opponent older item.',
                sequenceNumber: 1,
                usageOutcomeId: 'usage-dual-1'
              }
            ]
          })
        )
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-dual-2',
                historyEntryId: 'history-dual-2',
                historySummary: 'Feedback older item.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'double_down',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ],
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 2,
                initiatingParticipantId: 'participant-2',
                powerupId: 'block',
                recordedAt: '2026-04-04T10:05:03.000Z',
                reviewRecordId: 'review-dual-2',
                reviewSummary: 'Opponent newer item.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-dual-2'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-1 used List Teams'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Feedback newer item.'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-2 used Block'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Opponent newer item.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears any pending alert timeout when match identity changes', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-reset-1',
                historyEntryId: 'history-reset-1',
                historySummary: 'Active alert before reset.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'double_down',
                recordedAt: '2026-04-04T10:05:00.000Z'
              }
            ]
          })
        )
        .mockResolvedValue(buildFeed());

      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');

      const { rerender } = render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toBeInTheDocument();

      await act(async () => {
        rerender(
          <SpectatorPowerupFeed
            loadPowerupFeed={loadPowerupFeed}
            matchId="match-2"
            pollIntervalMilliseconds={25}
            sessionContext={registeredSession}
          />
        );
        await Promise.resolve();
      });

      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(screen.queryByTestId('spectator-powerup-transient-alert')).not.toBeInTheDocument();

      clearTimeoutSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders error feedback for thrown loading failures and falls back for non-Error rejections', async () => {
    const { rerender } = render(
      <SpectatorPowerupFeed
        loadPowerupFeed={() => Promise.reject(new Error('Powerup feed failed.'))}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Powerup feed failed.');

    rerender(
      <SpectatorPowerupFeed
        loadPowerupFeed={() => Promise.reject('non-error failure')}
        matchId="match-2"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to load spectator powerup activity.'
    );
  });

  it('uses timestamp and id tie-break sorting and preserves unknown powerup names in alert titles', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-sort-older',
                historyEntryId: 'history-a',
                historySummary: 'Older feedback entry.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'double_down',
                recordedAt: '2026-04-04T10:05:00.000Z'
              },
              {
                feedbackOutcomeId: 'feedback-sort-newer',
                historyEntryId: 'history-z',
                historySummary: 'Newer feedback entry.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'mystery_powerup',
                recordedAt: '2026-04-04T10:05:02.000Z'
              }
            ]
          })
        )
        .mockResolvedValueOnce(
          buildFeed({
            feedbackHistory: [
              {
                feedbackOutcomeId: 'feedback-sort-tie-1',
                historyEntryId: 'history-a',
                historySummary: 'Feedback tie entry A.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'list_teams',
                recordedAt: '2026-04-04T10:04:59.000Z'
              },
              {
                feedbackOutcomeId: 'feedback-sort-tie-2',
                historyEntryId: 'history-z',
                historySummary: 'Feedback tie entry Z.',
                initiatingParticipantId: 'participant-1',
                matchId: 'match-1',
                outcomeType: 'full_effect',
                powerupId: 'list_teams',
                recordedAt: '2026-04-04T10:04:59.000Z'
              }
            ],
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 2,
                initiatingParticipantId: 'participant-2',
                powerupId: 'steal',
                recordedAt: '2026-04-04T10:05:03.000Z',
                reviewRecordId: 'review-a',
                reviewSummary: 'Opponent tie record A.',
                sequenceNumber: 1,
                usageOutcomeId: 'usage-a'
              },
              {
                authoritativeStateVersion: 3,
                initiatingParticipantId: 'participant-2',
                powerupId: 'mystery_opp',
                recordedAt: '2026-04-04T10:05:03.000Z',
                reviewRecordId: 'review-z',
                reviewSummary: 'Opponent tie record Z.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-z'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-1 used mystery_powerup'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Newer feedback entry.'
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-2 used mystery_opp'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Opponent tie record Z.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('selects the newest opponent review record when opponent timestamps differ', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 1,
                initiatingParticipantId: 'participant-2',
                powerupId: 'steal',
                recordedAt: '2026-04-04T10:05:01.000Z',
                reviewRecordId: 'review-older',
                reviewSummary: 'Older opponent record.',
                sequenceNumber: 1,
                usageOutcomeId: 'usage-older'
              },
              {
                authoritativeStateVersion: 2,
                initiatingParticipantId: 'participant-2',
                powerupId: 'block',
                recordedAt: '2026-04-04T10:05:02.000Z',
                reviewRecordId: 'review-newer',
                reviewSummary: 'Newer opponent record.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-newer'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-2 used Block'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Newer opponent record.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('treats invalid recordedAt values as zero when ordering opponent review records', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi
        .fn()
        .mockResolvedValueOnce(buildFeed())
        .mockResolvedValueOnce(
          buildFeed({
            opponentUsageReviewRecords: [
              {
                authoritativeStateVersion: 1,
                initiatingParticipantId: 'participant-2',
                powerupId: 'steal',
                recordedAt: 'not-a-date',
                reviewRecordId: 'review-invalid',
                reviewSummary: 'Invalid date record.',
                sequenceNumber: 1,
                usageOutcomeId: 'usage-invalid'
              },
              {
                authoritativeStateVersion: 2,
                initiatingParticipantId: 'participant-2',
                powerupId: 'block',
                recordedAt: '2026-04-04T10:05:03.000Z',
                reviewRecordId: 'review-valid',
                reviewSummary: 'Valid newer record.',
                sequenceNumber: 2,
                usageOutcomeId: 'usage-valid'
              }
            ]
          })
        );

      render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={25}
          sessionContext={registeredSession}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25);
        await Promise.resolve();
      });

      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'participant-2 used Block'
      );
      expect(screen.getByTestId('spectator-powerup-transient-alert')).toHaveTextContent(
        'Valid newer record.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders fallback alert copy when feed loading fails without an Error object', async () => {
    render(
      <SpectatorPowerupFeed
        loadPowerupFeed={() => Promise.reject({ reason: 'network' })}
        matchId="match-1"
        pollIntervalMilliseconds={100000}
        sessionContext={registeredSession}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to load spectator powerup activity.'
    );
  });

  it('ignores rejected async feed responses that arrive after unmount', async () => {
    vi.useFakeTimers();

    try {
      const loadPowerupFeed = vi.fn().mockImplementation(
        () =>
          new Promise((_, reject) => {
            window.setTimeout(() => {
              reject(new Error('late failure'));
            }, 10);
          })
      );

      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { unmount } = render(
        <SpectatorPowerupFeed
          loadPowerupFeed={loadPowerupFeed}
          matchId="match-1"
          pollIntervalMilliseconds={100000}
          sessionContext={registeredSession}
        />
      );

      unmount();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20);
      });

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });
});
