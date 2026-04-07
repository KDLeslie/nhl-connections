/* Purpose: Verify the pre-match participant-rating page covers exact, provisional, hidden, loading, and retryable roster states. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createMatchParticipantRatingsStore } from '../state/matchParticipantRatings/matchParticipantRatingsState';
import { PreMatchRoomPage } from './PreMatchRoomPage';

const preMatchRoster = [
  {
    displayName: 'Viewer',
    participantId: 'participant-viewer'
  },
  {
    displayName: 'Opponent',
    participantId: 'participant-opponent'
  },
  {
    displayName: 'Prospect',
    participantId: 'participant-provisional'
  }
];

describe('PreMatchRoomPage', () => {
  it('loads pre-match roster ratings and renders exact and provisional participant states', async () => {
    const loadView = vi.fn().mockResolvedValue({
      autoRetryScheduled: false,
      generatedAt: '2026-03-24T03:00:00.000Z',
      kind: 'loaded' as const,
      manualRetryAvailable: false,
      matchId: 'match-pre',
      panelState: 'loaded' as const,
      participants: [
        {
          displayName: 'Viewer',
          exactEloRating: 1400,
          participantId: 'participant-viewer',
          policyReason: 'exact_rating_display' as const,
          ratingState: 'exact_rating' as const,
          stateLabelKey: 'EXACT_RATING' as const
        },
        {
          displayName: 'Opponent',
          exactEloRating: 1632,
          participantId: 'participant-opponent',
          policyReason: 'exact_rating_display' as const,
          ratingState: 'exact_rating' as const,
          stateLabelKey: 'EXACT_RATING' as const
        },
        {
          displayName: 'Prospect',
          exactEloRating: null,
          participantId: 'participant-provisional',
          policyReason: 'no_established_rating' as const,
          ratingState: 'provisional_unrated' as const,
          stateLabelKey: 'PROVISIONAL_OR_UNRATED' as const
        }
      ],
      phase: 'pre_match' as const,
      temporaryNoticeVisible: false,
      visibilityPolicy: 'exact_rating_display' as const
    });
    const store = createMatchParticipantRatingsStore({ loadView });

    render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre'
        }}
        store={store}
      />
    );

    expect(screen.getByTestId('participant-rating-status-loading')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('pre-match-participant-ratings')).toBeInTheDocument();
    });

    expect(loadView).toHaveBeenCalledWith(
      expect.objectContaining({
        matchId: 'match-pre',
        phase: 'pre_match',
        source: 'roster_open'
      })
    );
    expect(screen.getByTestId('pre-match-participant-rating-row-participant-opponent')).toHaveTextContent(
      'Opponent'
    );
    expect(screen.getAllByTestId('participant-rating-badge-value')[0]).toHaveTextContent('1400');
    expect(screen.getByText('1632')).toBeInTheDocument();
    expect(screen.getByText('Provisional or unrated')).toBeInTheDocument();
  });

  it('refreshes when the participant session signature changes even if the roster stays the same', async () => {
    const loadView = vi.fn().mockResolvedValue({
      autoRetryScheduled: false,
      generatedAt: '2026-03-24T03:00:00.000Z',
      kind: 'loaded' as const,
      manualRetryAvailable: false,
      matchId: 'match-pre',
      panelState: 'loaded' as const,
      participants: [
        {
          displayName: 'Viewer',
          exactEloRating: 1400,
          participantId: 'participant-viewer',
          policyReason: 'exact_rating_display' as const,
          ratingState: 'exact_rating' as const,
          stateLabelKey: 'EXACT_RATING' as const
        },
        {
          displayName: 'Opponent',
          exactEloRating: 1632,
          participantId: 'participant-opponent',
          policyReason: 'exact_rating_display' as const,
          ratingState: 'exact_rating' as const,
          stateLabelKey: 'EXACT_RATING' as const
        }
      ],
      phase: 'pre_match' as const,
      temporaryNoticeVisible: false,
      visibilityPolicy: 'exact_rating_display' as const
    });
    const store = createMatchParticipantRatingsStore({ loadView });
    const { rerender } = render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster.slice(0, 2)}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre-1'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1632')).toBeInTheDocument();
    });

    rerender(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster.slice(0, 2)}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre-2'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(loadView).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          source: 'panel_refresh',
          sessionContext: {
            participantId: 'participant-viewer',
            playerType: 'registered_user',
            sessionId: 'session-pre-2'
          }
        })
      );
    });
  });

  it('refreshes on roster changes and keeps the current roster in loading state instead of stale values', async () => {
    let resolveFirst: (value: unknown) => void = () => undefined;
    const firstRequest = new Promise((resolve) => {
      resolveFirst = resolve;
    });
    const loadView = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:00:01.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-pre',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1400,
            participantId: 'participant-viewer',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Late Joiner',
            exactEloRating: 1588,
            participantId: 'participant-late',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'exact_rating_display' as const
      });
    const store = createMatchParticipantRatingsStore({ loadView });
    const { rerender } = render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster.slice(0, 2)}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('participant-rating-badge-loading')).toHaveLength(2);
    });

    rerender(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={[
          preMatchRoster[0],
          {
            displayName: 'Late Joiner',
            participantId: 'participant-late'
          }
        ]}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pre-match-participant-rating-row-participant-late')).toHaveTextContent(
        'Late Joiner'
      );
    });
    expect(screen.queryByTestId('pre-match-participant-rating-row-participant-opponent')).not.toBeInTheDocument();
    expect(loadView).toHaveBeenLastCalledWith(
      expect.objectContaining({
        source: 'panel_refresh'
      })
    );

    resolveFirst({
      autoRetryScheduled: false,
      generatedAt: '2026-03-24T02:59:59.000Z',
      kind: 'loaded',
      manualRetryAvailable: false,
      matchId: 'match-pre',
      panelState: 'loaded',
      participants: [
        {
          displayName: 'Viewer',
          exactEloRating: 1400,
          participantId: 'participant-viewer',
          policyReason: 'exact_rating_display',
          ratingState: 'exact_rating',
          stateLabelKey: 'EXACT_RATING'
        },
        {
          displayName: 'Opponent',
          exactEloRating: 1632,
          participantId: 'participant-opponent',
          policyReason: 'exact_rating_display',
          ratingState: 'exact_rating',
          stateLabelKey: 'EXACT_RATING'
        }
      ],
      phase: 'pre_match',
      temporaryNoticeVisible: false,
      visibilityPolicy: 'exact_rating_display'
    });

    await waitFor(() => {
      expect(screen.getByText('1588')).toBeInTheDocument();
    });
  });

  it('renders restricted and retryable temporary states, then lets the player retry manually', async () => {
    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: true,
        generatedAt: '2026-03-24T03:00:02.000Z',
        kind: 'partial_success' as const,
        manualRetryAvailable: true,
        matchId: 'match-pre',
        nextAutoRetrySeconds: 5,
        panelState: 'partial_success' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1400,
            participantId: 'participant-viewer',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Opponent',
            exactEloRating: null,
            participantId: 'participant-opponent',
            policyReason: 'retrieval_temporarily_unavailable' as const,
            ratingState: 'temporarily_unavailable' as const,
            stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: true,
        visibilityPolicy: 'exact_rating_display' as const
      })
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:00:03.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-pre',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1400,
            participantId: 'participant-viewer',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Opponent',
            exactEloRating: 1632,
            participantId: 'participant-opponent',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Prospect',
            exactEloRating: null,
            participantId: 'participant-provisional',
            policyReason: 'no_established_rating' as const,
            ratingState: 'provisional_unrated' as const,
            stateLabelKey: 'PROVISIONAL_OR_UNRATED' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'exact_rating_display' as const
      });
    const store = createMatchParticipantRatingsStore({ loadView });

    render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('participant-rating-status-temporary')).toBeInTheDocument();
    });

    expect(screen.getByTestId('participant-rating-status-temporary')).toHaveTextContent(
      'temporarily unavailable'
    );
    expect(screen.getByText('1400')).toBeInTheDocument();
    expect(screen.getByText('Rating temporarily unavailable')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('participant-rating-status-manual-retry'));

    await waitFor(() => {
      expect(loadView).toHaveBeenLastCalledWith(
        expect.objectContaining({
          source: 'manual_retry'
        })
      );
    });

    await waitFor(() => {
      expect(screen.getByText('1632')).toBeInTheDocument();
    });
    expect(screen.getByText('Provisional or unrated')).toBeInTheDocument();
  });

  it('renders a guest-session fallback roster from returned participant ratings when no local roster is available', async () => {
    const store = createMatchParticipantRatingsStore({
      loadView: vi.fn().mockResolvedValue({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:00:04.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-pre',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Guest Viewer',
            exactEloRating: null,
            participantId: 'participant-guest-viewer',
            policyReason: 'no_established_rating' as const,
            ratingState: 'provisional_unrated' as const,
            stateLabelKey: 'PROVISIONAL_OR_UNRATED' as const
          },
          {
            displayName: 'Registered Opponent',
            exactEloRating: 1610,
            participantId: 'participant-registered-opponent',
            policyReason: 'exact_rating_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'exact_rating_display' as const
      })
    });

    render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={[]}
        sessionContext={{
          guestSessionId: 'guest-pre',
          participantId: 'participant-guest-viewer',
          playerType: 'guest_user'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pre-match-participant-rating-row-participant-registered-opponent')).toHaveTextContent(
        'Registered Opponent'
      );
    });
    expect(screen.getByText('1610')).toBeInTheDocument();
    expect(screen.getByText('Provisional or unrated')).toBeInTheDocument();
  });

  it('shows access denied and hides the roster when no pre-match session context is available', async () => {
    render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster}
        sessionContext={null}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('participant-rating-status-access-denied')).toHaveTextContent(
        'Log in or start a guest session to load participant ratings.'
      );
    });
    expect(screen.queryByTestId('pre-match-participant-ratings')).not.toBeInTheDocument();
  });

  it('keeps participant names visible during full temporary-unavailable pre-match failures', async () => {
    const store = createMatchParticipantRatingsStore({
      loadView: vi.fn().mockResolvedValue({
        autoRetryScheduled: true,
        kind: 'temporary_unavailable' as const,
        manualRetryAvailable: true,
        matchId: 'match-pre',
        message: 'Participant ratings are temporarily unavailable. We will keep retrying.',
        messageCode: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE' as const,
        nextAutoRetrySeconds: 5,
        panelState: 'temporarily_unavailable' as const,
        phase: 'pre_match' as const,
        retryable: true,
        status: 'temporary_unavailable' as const
      })
    });

    render(
      <PreMatchRoomPage
        matchId="match-pre"
        participantRoster={preMatchRoster.slice(0, 2)}
        sessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-pre'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('participant-rating-status-temporary')).toBeInTheDocument();
    });
    expect(screen.getByTestId('pre-match-participant-rating-row-participant-viewer')).toHaveTextContent(
      'Viewer'
    );
    expect(screen.getAllByText('Rating temporarily unavailable')).toHaveLength(2);
  });
});
