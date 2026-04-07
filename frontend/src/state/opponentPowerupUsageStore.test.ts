/* Purpose: Verify UC-16 opponent usage store behavior for loading review data, realtime ordering, reconnect restoration, and listener lifecycle. */

import { describe, expect, it, vi } from 'vitest';
import type { OpponentPowerupUsagePresentationMode } from '../services/opponentPowerupUsageTypes';
import {
  createInitialOpponentPowerupUsageState,
  createOpponentPowerupUsageStore
} from './opponentPowerupUsageStore';

const registeredSessionContext = {
  participantId: 'account:viewer',
  playerType: 'registered_user' as const,
  sessionId: 'session-viewer'
};

function createRealtimePayload({
  presentationMode = 'rich_notice' as const,
  sequenceNumber = 1,
  usageOutcomeId = 'usage-1'
}: {
  presentationMode?: OpponentPowerupUsagePresentationMode;
  sequenceNumber?: number;
  usageOutcomeId?: string;
} = {}) {
  return {
    activationRequestId: 'activation-1',
    affectedView: {
      availableActionsChanged: true,
      chainStateChanged: false,
      timerStateChanged: true,
      turnStateChanged: true
    },
    authoritativeStateVersion: sequenceNumber,
    effectSummary: 'Target Lock prevented one action.',
    headlineText: 'account:opponent activated Target Lock.',
    initiatingParticipantId: 'account:opponent',
    matchId: 'match-1',
    powerupId: 'powerup-target-lock',
    presentationMode,
    publishedAt: '2026-03-29T18:30:00.000Z',
    recipientParticipantId: 'account:viewer',
    sequenceNumber,
    usageOutcomeId
  };
}

describe('opponentPowerupUsageStore', () => {
  it('exposes an initial idle state', () => {
    expect(createInitialOpponentPowerupUsageState()).toEqual({
      fallbackNotice: null,
      latestNotice: null,
      loadState: 'idle',
      matchId: null,
      orderedNotices: [],
      participantId: null,
      reconnectSummaries: [],
      reviewRecords: [],
      sequenceNumber: 0,
      staleSequenceDrops: 0
    });
  });

  it('loads review records and applies realtime ordering with stale-drop protection', async () => {
    const store = createOpponentPowerupUsageStore({
      loadReconnectSummary: vi.fn(),
      loadReviewRecords: vi.fn().mockResolvedValue({
        data: {
          entries: [
            {
              authoritativeStateVersion: 1,
              initiatingParticipantId: 'account:opponent',
              powerupId: 'powerup-target-lock',
              recordedAt: '2026-03-29T18:30:00.000Z',
              reviewRecordId: 'review-1',
              reviewSummary: 'summary',
              sequenceNumber: 1,
              usageOutcomeId: 'usage-1'
            }
          ],
          matchId: 'match-1'
        },
        kind: 'review_records_loaded',
        status: 200
      })
    });

    await store.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(store.getState().loadState).toBe('loaded');
    expect(store.getState().reviewRecords).toHaveLength(1);

    store.applyRealtimeEvent({
      eventType: 'opponent_powerup_usage',
      payload: createRealtimePayload({
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      })
    });

    expect(store.getState().latestNotice?.usageOutcomeId).toBe('usage-1');
    expect(store.getState().orderedNotices).toHaveLength(1);

    store.applyRealtimeEvent({
      eventType: 'opponent_powerup_usage',
      payload: createRealtimePayload({
        sequenceNumber: 1,
        usageOutcomeId: 'usage-duplicate'
      })
    });

    expect(store.getState().staleSequenceDrops).toBe(1);

    store.applyRealtimeEvent({
      eventType: 'opponent_powerup_usage',
      payload: createRealtimePayload({
        presentationMode: 'text_fallback',
        sequenceNumber: 2,
        usageOutcomeId: 'usage-2'
      })
    });

    expect(store.getState().orderedNotices).toHaveLength(2);
    expect(store.getState().fallbackNotice?.usageOutcomeId).toBe('usage-2');
  });

  it('keeps state unchanged for unrelated realtime events', () => {
    const store = createOpponentPowerupUsageStore();

    const before = store.getState();
    store.applyRealtimeEvent({
      eventType: 'other_event' as never,
      payload: {} as never
    });
    expect(store.getState()).toBe(before);
  });

  it('transitions to error when review records fail to load or no session is available', async () => {
    const storeNoSession = createOpponentPowerupUsageStore();
    await storeNoSession.loadReviewRecords({
      matchId: 'match-1',
      session: null
    });
    expect(storeNoSession.getState().loadState).toBe('error');

    const storeErrorResult = createOpponentPowerupUsageStore({
      loadReviewRecords: vi.fn().mockResolvedValue({
        errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
        kind: 'error',
        message: 'Forbidden.',
        status: 403
      }),
      loadReconnectSummary: vi.fn()
    });

    await storeErrorResult.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(storeErrorResult.getState().loadState).toBe('error');

    const storeThrownError = createOpponentPowerupUsageStore({
      loadReviewRecords: vi.fn().mockRejectedValue(new Error('network down')),
      loadReconnectSummary: vi.fn()
    });

    await storeThrownError.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(storeThrownError.getState().loadState).toBe('error');
  });

  it('loads reconnect summaries and handles reconnect failures', async () => {
    const loadReconnectSummary = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          matchId: 'match-1',
          participantId: 'account:viewer',
          resyncStatus: 'complete',
          stateSnapshot: {},
          summaries: [
            {
              authoritativeStateVersion: 3,
              initiatingParticipantId: 'account:opponent',
              participantId: 'account:viewer',
              powerupId: 'powerup-target-lock',
              publishedAt: '2026-03-29T18:30:03.000Z',
              reconnectSummaryId: 'reconnect-1',
              sequenceNumber: 3,
              summaryMessage: 'Recovered summary',
              usageOutcomeId: 'usage-3'
            }
          ]
        },
        kind: 'reconnect_loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
        kind: 'error',
        message: 'Forbidden',
        status: 403
      })
      .mockRejectedValueOnce(new Error('reconnect failed'));

    const store = createOpponentPowerupUsageStore({
      loadReconnectSummary,
      loadReviewRecords: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          matchId: 'match-1'
        },
        kind: 'review_records_loaded',
        status: 200
      })
    });

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().reconnectSummaries).toHaveLength(0);

    await store.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().reconnectSummaries).toHaveLength(1);
    expect(store.getState().sequenceNumber).toBe(3);

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');
  });

  it('supports subscribe, unsubscribe, and dispose listener lifecycle', async () => {
    const listener = vi.fn();
    const store = createOpponentPowerupUsageStore({
      loadReconnectSummary: vi.fn(),
      loadReviewRecords: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          matchId: 'match-1'
        },
        kind: 'review_records_loaded',
        status: 200
      })
    });

    const unsubscribe = store.subscribe(listener);

    await store.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(listener).toHaveBeenCalled();

    listener.mockClear();
    unsubscribe();

    await store.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(listener).not.toHaveBeenCalled();

    store.dispose();
    const postDisposeListener = vi.fn();
    store.subscribe(postDisposeListener);

    await store.loadReviewRecords({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(postDisposeListener).toHaveBeenCalled();
  });
});
