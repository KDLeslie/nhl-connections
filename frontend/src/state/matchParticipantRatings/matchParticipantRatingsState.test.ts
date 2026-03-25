/* Purpose: Verify participant-rating store transitions for loading, partial recovery, retries, denial, and stale-result suppression. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMatchParticipantRatingsStore } from './matchParticipantRatingsState';

describe('matchParticipantRatingsState', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns access-denied when no match session context is provided', async () => {
    const store = createMatchParticipantRatingsStore();

    const result = await store.loadParticipantRatings({
      matchId: 'match-1',
      phase: 'pre_match',
      sessionContext: null,
      source: 'roster_open'
    });

    expect(result.panelState).toBe('access_denied');
    expect(result.message).toMatch(/log in or start a guest session/i);
  });

  it('returns the current state when retry or reconnect are requested before any load has started', async () => {
    const store = createMatchParticipantRatingsStore();

    await expect(store.retry()).resolves.toEqual(store.getState());
    await expect(store.reloadAfterReconnect()).resolves.toEqual(store.getState());
  });

  it('maps loaded and partial-success responses while notifying subscribers', async () => {
    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T02:00:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-2',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'opponent',
            exactEloRating: 1600,
            participantId: 'participant-2',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      })
      .mockResolvedValueOnce({
        autoRetryScheduled: true,
        generatedAt: '2026-03-24T02:00:01.000Z',
        kind: 'partial_success' as const,
        manualRetryAvailable: true,
        matchId: 'match-2',
        nextAutoRetrySeconds: 5,
        panelState: 'partial_success' as const,
        participants: [
          {
            displayName: 'opponent',
            exactEloRating: null,
            participantId: 'participant-2',
            policyReason: 'retrieval_temporarily_unavailable' as const,
            ratingState: 'temporarily_unavailable' as const,
            stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE' as const
          }
        ],
        phase: 'pre_match' as const,
        temporaryNoticeVisible: true,
        visibilityPolicy: 'ranked_exact_display' as const
      });
    const listener = vi.fn();
    const store = createMatchParticipantRatingsStore({ loadView });
    const unsubscribe = store.subscribe(listener);
    const sessionContext = {
      participantId: 'participant-1',
      playerType: 'registered_user' as const,
      sessionId: 'session-1'
    };

    const loaded = await store.loadParticipantRatings({
      matchId: 'match-2',
      phase: 'pre_match',
      sessionContext,
      source: 'roster_open'
    });
    const partial = await store.loadParticipantRatings({
      matchId: 'match-2',
      phase: 'pre_match',
      sessionContext,
      source: 'panel_refresh'
    });

    expect(loaded.panelState).toBe('loaded');
    expect(loaded.participants).toHaveLength(1);
    expect(partial.panelState).toBe('partial_success');
    expect(partial.autoRetryScheduled).toBe(true);
    expect(listener).toHaveBeenCalled();

    unsubscribe();
    store.dispose();
  });

  it('schedules automatic retry for partial or temporary failures and supports manual retry and reconnect reload', async () => {
    vi.useFakeTimers();

    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: true,
        generatedAt: '2026-03-24T02:10:00.000Z',
        kind: 'partial_success' as const,
        manualRetryAvailable: true,
        matchId: 'match-3',
        nextAutoRetrySeconds: 5,
        panelState: 'partial_success' as const,
        participants: [],
        phase: 'in_match' as const,
        temporaryNoticeVisible: true,
        visibilityPolicy: 'ranked_exact_display' as const
      })
      .mockResolvedValue({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T02:10:05.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-3',
        panelState: 'loaded' as const,
        participants: [],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      });
    const store = createMatchParticipantRatingsStore({ loadView });
    const sessionContext = {
      participantId: 'participant-1',
      playerType: 'registered_user' as const,
      sessionId: 'session-2'
    };

    const temporary = await store.loadParticipantRatings({
      matchId: 'match-3',
      phase: 'in_match',
      sessionContext,
      source: 'panel_open'
    });

    expect(temporary.panelState).toBe('partial_success');
    expect(temporary.autoRetryScheduled).toBe(true);

    await vi.advanceTimersByTimeAsync(5000);
    expect(loadView).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        source: 'auto_retry'
      })
    );

    await store.retry();
    expect(loadView).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'manual_retry'
      })
    );

    await store.reloadAfterReconnect();
    expect(loadView).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'reconnect_reload'
      })
    );

    store.dispose();
  });

  it('suppresses stale request completion and maps thrown and denied branches', async () => {
    let resolveFirst: (value: unknown) => void = () => undefined;
    const firstRequest = new Promise((resolve) => {
      resolveFirst = resolve;
    });
    const loadView = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T02:20:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-4',
        panelState: 'loaded' as const,
        participants: [
          {
            displayName: 'current',
            exactEloRating: 1501,
            participantId: 'participant-current',
            policyReason: 'ranked_exact_display' as const,
            ratingState: 'exact_rating' as const,
            stateLabelKey: 'EXACT_RATING' as const
          }
        ],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      })
      .mockResolvedValueOnce({
        errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
        kind: 'access_denied' as const,
        message: 'forbidden'
      })
      .mockRejectedValueOnce(new Error('network-failure'));

    const store = createMatchParticipantRatingsStore({ loadView });
    const sessionContext = {
      participantId: 'participant-1',
      playerType: 'registered_user' as const,
      sessionId: 'session-3'
    };

    const firstLoad = store.loadParticipantRatings({
      matchId: 'match-4',
      phase: 'in_match',
      sessionContext,
      source: 'panel_open'
    });
    const secondLoad = store.loadParticipantRatings({
      matchId: 'match-4',
      phase: 'in_match',
      sessionContext,
      source: 'panel_refresh'
    });

    resolveFirst({
      autoRetryScheduled: false,
      generatedAt: '2026-03-24T02:19:00.000Z',
      kind: 'loaded',
      manualRetryAvailable: false,
      matchId: 'match-4',
      panelState: 'loaded',
      participants: [
        {
          displayName: 'stale',
          exactEloRating: 1400,
          participantId: 'participant-stale',
          policyReason: 'ranked_exact_display',
          ratingState: 'exact_rating',
          stateLabelKey: 'EXACT_RATING'
        }
      ],
      phase: 'in_match',
      temporaryNoticeVisible: false,
      visibilityPolicy: 'ranked_exact_display'
    });

    await Promise.all([firstLoad, secondLoad]);

    expect(store.getState().participants[0]?.participantId).toBe('participant-current');

    const denied = await store.loadParticipantRatings({
      matchId: 'match-4',
      phase: 'in_match',
      sessionContext,
      source: 'panel_refresh'
    });

    expect(denied.panelState).toBe('access_denied');

    const failed = await store.loadParticipantRatings({
      matchId: 'match-4',
      phase: 'in_match',
      sessionContext,
      source: 'panel_refresh'
    });

    expect(failed.panelState).toBe('temporary_unavailable');
    expect(failed.manualRetryAvailable).toBe(true);

    store.dispose();
  });

  it('suppresses stale rejected requests when a newer request has already completed', async () => {
    let rejectFirst: (error: Error) => void = () => undefined;
    const firstRequest = new Promise((_, reject) => {
      rejectFirst = reject as (error: Error) => void;
    });
    const loadView = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        generatedAt: '2026-03-24T02:21:00.000Z',
        kind: 'loaded' as const,
        manualRetryAvailable: false,
        matchId: 'match-5',
        panelState: 'loaded' as const,
        participants: [],
        phase: 'in_match' as const,
        temporaryNoticeVisible: false,
        visibilityPolicy: 'ranked_exact_display' as const
      });

    const store = createMatchParticipantRatingsStore({ loadView });
    const sessionContext = {
      participantId: 'participant-1',
      playerType: 'registered_user' as const,
      sessionId: 'session-5'
    };

    const firstLoad = store.loadParticipantRatings({
      matchId: 'match-5',
      phase: 'in_match',
      sessionContext,
      source: 'panel_open'
    });
    const secondLoad = store.loadParticipantRatings({
      matchId: 'match-5',
      phase: 'in_match',
      sessionContext,
      source: 'panel_refresh'
    });

    rejectFirst(new Error('stale-network-failure'));

    await Promise.all([firstLoad, secondLoad]);

    expect(store.getState().panelState).toBe('loaded');
    expect(store.getState().message).toBeNull();

    store.dispose();
  });
});
