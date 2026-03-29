/* Purpose: Verify match page self-rating visibility plus in-match participant-rating loading, retry, restriction, and reconnect behavior. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';
import { createMatchPowerupFeedbackStore } from '../state/matchPowerupFeedbackStore';
import { createMatchPowerupStore } from '../state/matchPowerupStore';
import { createMatchParticipantRatingsStore } from '../state/matchParticipantRatings/matchParticipantRatingsState';
import { MatchPage } from './MatchPage';

function createStaticStore(state: CompetitiveRatingState) {
  return {
    getState: () => state,
    loadForContext: async () => state,
    subscribe: () => () => undefined
  } as ReturnType<typeof createCompetitiveRatingStore>;
}

const participantRoster = [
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

describe('MatchPage', () => {
  it('enables ranked match start when a rating is available', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: true,
        eloRating: 1502,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        messageCode: 'NONE',
        requestedContext: 'ranked_match',
        status: 'existing_rating'
      }),
      read: async () => ({
        eloRating: 1502,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        lastRetrievedAt: '2026-03-16T00:00:01.000Z',
        visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
      })
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Start Ranked Match' })).toBeEnabled();
  });

  it('shows blocked warnings and disables ranked match start for temporary unavailability', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: false,
        kind: 'temporary_unavailable',
        message: 'Competitive rating is temporarily unavailable while your existing record is repaired.',
        messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
        rankedEntryBlocked: true,
        reason: 'existing_record_invalid',
        requestedContext: 'ranked_match',
        retryable: true,
        status: 'temporary_unavailable'
      }),
      read: async () => ({
        errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
        kind: 'temporary_unavailable',
        message: 'Unavailable',
        reason: 'existing_record_invalid',
        retryable: true
      })
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
        'temporarily unavailable while your existing record is repaired'
      );
    });
    expect(screen.getByRole('button', { name: 'Ranked Match Unavailable' })).toBeDisabled();
    expect(screen.getByTestId('competitive-rating-warning-blocked')).toBeInTheDocument();
  });

  it('shows account-required warning when no session is available', async () => {
    render(<MatchPage sessionContext={null} />);

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    });
    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ranked Match Unavailable' })).toBeDisabled();
  });

  it('renders only the participant ratings panel in participant-panel-only mode', async () => {
    const participantRatingsStore = createMatchParticipantRatingsStore({
      loadView: vi.fn().mockResolvedValue({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:10:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-private-live',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: null,
            participantId: 'participant-viewer',
            policyReason: 'private_match_visibility' as const,
            ratingState: 'rating_hidden' as const,
            stateLabelKey: 'RATING_HIDDEN' as const
          },
          {
            displayName: 'Opponent',
            exactEloRating: null,
            participantId: 'participant-opponent',
            policyReason: 'private_match_visibility' as const,
            ratingState: 'rating_hidden' as const,
            stateLabelKey: 'RATING_HIDDEN' as const
          }
        ],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'restricted_rating_hidden' as const
      })
    });
    const competitiveRatingStore = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: false,
      eloRating: null,
      ensureStatus: null,
      initializedAt: null,
      lastRetrievedAt: null,
      message: 'Account required',
      messageCode: 'ACCOUNT_REQUIRED',
      rankedEntryBlocked: true,
      reason: null,
      status: 'access_denied'
    });

    render(
      <MatchPage
        displayMode="participant_panel_only"
        matchId="match-private-live"
        participantRatingsStore={participantRatingsStore}
        participantSessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-private-live'
        }}
        participantRoster={participantRoster.slice(0, 2)}
        sessionContext={null}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('match-participant-ratings-panel')).toBeInTheDocument();
      expect(screen.getAllByText('Rating hidden')).toHaveLength(2);
    });

    expect(screen.queryByTestId('competitive-rating-warning')).not.toBeInTheDocument();
    expect(screen.queryByTestId('competitive-rating-badge')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ranked match/i })).not.toBeInTheDocument();
  });

  it('loads in-match participant ratings, supports manual retry, and reloads after reconnect', async () => {
    const liveParticipantSessionContext = {
      participantId: 'participant-viewer',
      playerType: 'registered_user' as const,
      sessionId: 'session-live'
    };
    const liveSessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-match'
    };
    const reducedParticipantRoster = participantRoster.slice(0, 2);
    const participantLoadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:10:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-live',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1502,
            participantId: 'participant-viewer',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Opponent',
            exactEloRating: 1632,
            participantId: 'participant-opponent',
            policyReason: 'ranked_exact_display' as const,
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
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      })
      .mockResolvedValueOnce({
        autoRetryScheduled: true,
        kind: 'temporary_unavailable' as const,
        manualRetryAvailable: true,
        matchId: 'match-live',
        message: 'Participant ratings are temporarily unavailable. We will keep retrying.',
        messageCode: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE' as const,
        nextAutoRetrySeconds: 5,
        panelState: 'temporarily_unavailable' as const,
        phase: 'in_match' as const,
        retryable: true,
        status: 'temporary_unavailable' as const
      })
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:10:02.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-live',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1502,
            participantId: 'participant-viewer',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          },
          {
            displayName: 'Opponent',
            exactEloRating: 1632,
            participantId: 'participant-opponent',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      });
    const participantRatingsStore = createMatchParticipantRatingsStore({
      loadView: participantLoadView
    });
    const competitiveRatingStore = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: true,
      eloRating: 1508,
      ensureStatus: null,
      initializedAt: '2026-03-16T00:00:00.000Z',
      lastRetrievedAt: '2026-03-16T00:00:01.000Z',
      message: null,
      messageCode: 'NONE',
      rankedEntryBlocked: false,
      reason: null,
      status: 'available'
    });
    const { rerender } = render(
      <MatchPage
        matchId="match-live"
        participantRatingsStore={participantRatingsStore}
        participantRoster={participantRoster}
        participantSessionContext={liveParticipantSessionContext}
        sessionContext={liveSessionContext}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1632')).toBeInTheDocument();
    });

    expect(participantLoadView).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        matchId: 'match-live',
        phase: 'in_match',
        source: 'panel_open'
      })
    );
    expect(screen.getByTestId('match-participant-rating-row-participant-opponent')).toHaveTextContent(
      'Opponent'
    );
    expect(screen.getByText('Provisional or unrated')).toBeInTheDocument();

    rerender(
      <MatchPage
        matchId="match-live"
        participantRatingsReconnectVersion={0}
        participantRatingsStore={participantRatingsStore}
        participantRoster={reducedParticipantRoster}
        participantSessionContext={liveParticipantSessionContext}
        sessionContext={liveSessionContext}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(participantLoadView).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          source: 'panel_refresh'
        })
      );
    });

    expect(screen.getByTestId('participant-rating-status-temporary')).toBeInTheDocument();
    expect(screen.getAllByText('Rating temporarily unavailable')).toHaveLength(2);

    await userEvent.click(screen.getByTestId('participant-rating-status-manual-retry'));

    await waitFor(() => {
      expect(participantLoadView).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          source: 'manual_retry'
        })
      );
    });

    rerender(
      <MatchPage
        matchId="match-live"
        participantRatingsReconnectVersion={1}
        participantRatingsStore={participantRatingsStore}
        participantRoster={reducedParticipantRoster}
        participantSessionContext={liveParticipantSessionContext}
        sessionContext={liveSessionContext}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(participantLoadView).toHaveBeenNthCalledWith(
        4,
        expect.objectContaining({
          source: 'reconnect_reload'
        })
      );
    });
  });

  it('renders a guest-session fallback roster from returned participant ratings when no local roster is available', async () => {
    const participantRatingsStore = createMatchParticipantRatingsStore({
      loadView: vi.fn().mockResolvedValue({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:10:04.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-guest',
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
            exactEloRating: 1620,
            participantId: 'participant-registered-opponent',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      })
    });

    render(
      <MatchPage
        matchId="match-guest"
        participantRatingsStore={participantRatingsStore}
        participantRoster={[]}
        participantSessionContext={{
          guestSessionId: 'guest-match',
          participantId: 'participant-guest-viewer',
          playerType: 'guest_user'
        }}
        sessionContext={null}
        store={createStaticStore({
          context: 'ranked_match',
          contextAccessAllowed: false,
          eloRating: null,
          ensureStatus: null,
          initializedAt: null,
          lastRetrievedAt: null,
          message: 'Account required',
          messageCode: 'ACCOUNT_REQUIRED',
          rankedEntryBlocked: true,
          reason: null,
          status: 'access_denied'
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('match-participant-rating-row-participant-registered-opponent')).toHaveTextContent(
        'Registered Opponent'
      );
    });
    expect(screen.getByText('1620')).toBeInTheDocument();
    expect(screen.getByText('Provisional or unrated')).toBeInTheDocument();
  });

  it('renders restricted and access-denied in-match participant rating states', async () => {
    const participantRatingsStore = createMatchParticipantRatingsStore({
      loadView: vi
        .fn()
        .mockResolvedValueOnce({
          autoRetryScheduled: false,
          generatedAt: '2026-03-24T03:10:03.000Z',
          kind: 'loaded' as const,
          manualRetryAvailable: false,
          matchId: 'match-hidden',
          panelState: 'loaded' as const,
          participants: [
            {
              displayName: 'Viewer',
              exactEloRating: null,
              participantId: 'participant-viewer',
              policyReason: 'privacy_restriction' as const,
              ratingState: 'rating_hidden' as const,
              stateLabelKey: 'RATING_HIDDEN' as const
            },
            {
              displayName: 'Opponent',
              exactEloRating: null,
              participantId: 'participant-opponent',
              policyReason: 'privacy_restriction' as const,
              ratingState: 'rating_hidden' as const,
              stateLabelKey: 'RATING_HIDDEN' as const
            }
          ],
          phase: 'in_match' as const,
          temporaryNoticeVisible: false,
          visibilityPolicy: 'restricted_rating_hidden' as const
        })
        .mockResolvedValueOnce({
          errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
          kind: 'access_denied' as const,
          message: 'Log in or start a guest session to load participant ratings.'
        })
    });
    const competitiveRatingStore = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: false,
      eloRating: null,
      ensureStatus: null,
      initializedAt: null,
      lastRetrievedAt: null,
      message: 'Account required',
      messageCode: 'ACCOUNT_REQUIRED',
      rankedEntryBlocked: true,
      reason: null,
      status: 'access_denied'
    });
    const { rerender } = render(
      <MatchPage
        matchId="match-hidden"
        participantRatingsStore={participantRatingsStore}
        participantRoster={participantRoster.slice(0, 2)}
        participantSessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-hidden'
        }}
        sessionContext={null}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('participant-rating-status-restricted')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Rating hidden')).toHaveLength(2);

    rerender(
      <MatchPage
        matchId="match-hidden"
        participantRatingsReconnectVersion={0}
        participantRatingsStore={participantRatingsStore}
        participantRoster={participantRoster.slice(0, 2)}
        participantSessionContext={null}
        sessionContext={null}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('participant-rating-status-access-denied')).toHaveTextContent(
        'Log in or start a guest session to load participant ratings.'
      );
    });
    expect(screen.queryByTestId('match-participant-ratings')).not.toBeInTheDocument();
  });

  it('defaults badge mode to existing-rating when available state omits ensure status', async () => {
    const store = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: true,
      eloRating: 1508,
      ensureStatus: null,
      initializedAt: '2026-03-16T00:00:00.000Z',
      lastRetrievedAt: '2026-03-16T00:00:01.000Z',
      message: null,
      messageCode: 'NONE',
      rankedEntryBlocked: false,
      reason: null,
      status: 'available'
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match-static'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByText('Current Competitive Rating')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Ranked Match' })).toBeEnabled();
  });

  it('wires the UC-15 feedback store for history load and reconnect summary refresh', async () => {
    const participantRatingsStore = createMatchParticipantRatingsStore({
      loadView: vi.fn().mockResolvedValue({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T03:10:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-uc15',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'Viewer',
            exactEloRating: 1500,
            participantId: 'participant-viewer',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      })
    });
    const competitiveRatingStore = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: true,
      eloRating: 1500,
      ensureStatus: null,
      initializedAt: '2026-03-16T00:00:00.000Z',
      lastRetrievedAt: '2026-03-16T00:00:01.000Z',
      message: null,
      messageCode: 'NONE',
      rankedEntryBlocked: false,
      reason: null,
      status: 'available'
    });
    const feedbackLoadHistory = vi.fn().mockResolvedValue({});
    const feedbackLoadReconnectSummary = vi.fn().mockResolvedValue({});
    const powerupFeedbackStore = {
      applyRealtimeEvent: vi.fn(),
      dispose: vi.fn(),
      getState: () => ({
        fallbackNotice: null,
        feedbackHistory: [
          {
            feedbackOutcomeId: 'feedback-1',
            historyEntryId: 'history-1',
            historySummary: 'Momentum Boost applied successfully.',
            initiatingParticipantId: 'participant-viewer',
            matchId: 'match-uc15',
            outcomeType: 'full_effect',
            powerupId: 'powerup-momentum',
            recordedAt: '2026-03-28T20:00:00.000Z'
          }
        ],
        latestExplicitFeedback: null,
        loadState: 'loaded',
        matchId: 'match-uc15',
        participantId: 'participant-viewer',
        reconnectSummaries: [],
        staleVersionDrops: 0,
        stateVersion: 1
      }),
      loadHistory: feedbackLoadHistory,
      loadReconnectSummary: feedbackLoadReconnectSummary,
      recoverFeedback: vi.fn(),
      subscribe: () => () => undefined
    } as ReturnType<typeof createMatchPowerupFeedbackStore>;
    const powerupStore = {
      activateSelectedPowerup: vi.fn().mockResolvedValue({}),
      applyRealtimeEvent: vi.fn(),
      dispose: vi.fn(),
      getState: () => ({
        activationInFlight: false,
        banner: null,
        lastActivationOutcome: null,
        lastActivationRequestId: null,
        loadState: 'loaded',
        matchId: 'match-uc15',
        matchStateAllowsPowerups: true,
        participantId: 'participant-viewer',
        powerups: [],
        selectedPowerupId: null,
        selectedTargetParticipantId: null,
        staleVersionDrops: 0,
        stateVersion: 0
      }),
      load: vi.fn().mockResolvedValue({}),
      resync: vi.fn().mockResolvedValue({}),
      selectPowerup: vi.fn(),
      selectTargetParticipant: vi.fn(),
      subscribe: () => () => undefined
    } as ReturnType<typeof createMatchPowerupStore>;

    const { rerender } = render(
      <MatchPage
        matchId="match-uc15"
        participantRatingsStore={participantRatingsStore}
        participantSessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-uc15'
        }}
        powerupFeedbackStore={powerupFeedbackStore}
        powerupStore={powerupStore}
        sessionContext={null}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(feedbackLoadHistory).toHaveBeenCalledWith({
        matchId: 'match-uc15',
        session: {
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-uc15'
        }
      });
    });
    expect(screen.getByTestId('powerup-history-panel')).toBeInTheDocument();

    rerender(
      <MatchPage
        matchId="match-uc15"
        participantRatingsReconnectVersion={1}
        participantRatingsStore={participantRatingsStore}
        participantSessionContext={{
          participantId: 'participant-viewer',
          playerType: 'registered_user',
          sessionId: 'session-uc15'
        }}
        powerupFeedbackStore={powerupFeedbackStore}
        powerupStore={powerupStore}
        sessionContext={null}
        store={competitiveRatingStore}
      />
    );

    await waitFor(() => {
      expect(feedbackLoadReconnectSummary).toHaveBeenCalledWith({
        matchId: 'match-uc15'
      });
    });
  });
});
