/* Purpose: Verify UC-15 feedback store behavior for loading, realtime ordering, reconnect restoration, and fallback recovery. */
import { describe, expect, it, vi } from 'vitest';
import type { MatchPowerupFeedbackDeliveryMode } from '../services/matchPowerupFeedbackTypes';
import {
  createInitialMatchPowerupFeedbackState,
  createMatchPowerupFeedbackStore
} from './matchPowerupFeedbackStore';

const registeredSessionContext = {
  participantId: 'account:initiator',
  playerType: 'registered_user' as const,
  sessionId: 'session-initiator'
};

function createRealtimePayload({
  deliveryMode = 'explicit_message' as const,
  historyEntryId = 'history-1',
  outcomeType = 'full_effect' as const,
  stateVersion = 1
}: {
  deliveryMode?: MatchPowerupFeedbackDeliveryMode;
  historyEntryId?: string;
  outcomeType?: 'fallback_recovered' | 'full_effect' | 'partial_effect';
  stateVersion?: number;
} = {}) {
  return {
    activationRequestId: 'activation-1',
    affectedView: {
      availableActionsChanged: true,
      chainStateChanged: false,
      historyChanged: true,
      timerStateChanged: true,
      turnStateChanged: true
    },
    authoritativeStateVersion: stateVersion,
    deliveryMode,
    effectSummary: deliveryMode === 'explicit_message' ? 'Target Lock is active.' : null,
    feedbackOutcomeId: 'feedback-1',
    headlineMessage: deliveryMode === 'explicit_message' ? 'Target Lock applied successfully.' : null,
    historyEntryId,
    initiatingParticipantId: 'account:initiator',
    matchId: 'match-1',
    outcomeType,
    powerupId: 'powerup-target-lock',
    publishedAt: '2026-03-28T20:00:00.000Z',
    recipientMode:
      deliveryMode === 'explicit_message'
        ? ('initiating_player' as const)
        : ('state_only_participant' as const),
    recipientParticipantId:
      deliveryMode === 'explicit_message'
        ? 'account:initiator'
        : 'account:state-only'
  };
}

describe('matchPowerupFeedbackStore', () => {
  it('exposes an initial idle state', () => {
    expect(createInitialMatchPowerupFeedbackState()).toEqual({
      fallbackNotice: null,
      feedbackHistory: [],
      latestExplicitFeedback: null,
      loadState: 'idle',
      matchId: null,
      participantId: null,
      reconnectSummaries: [],
      staleVersionDrops: 0,
      stateVersion: 0
    });
  });

  it('handles history loading success, explicit/state-only realtime updates, and stale drops', async () => {
    const store = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockResolvedValue({
        data: {
          entries: [
            {
              feedbackOutcomeId: 'feedback-seeded',
              historyEntryId: 'history-seeded',
              historySummary: 'Momentum Boost applied successfully.',
              initiatingParticipantId: 'account:initiator',
              matchId: 'match-1',
              outcomeType: 'full_effect',
              powerupId: 'powerup-momentum',
              recordedAt: '2026-03-28T19:59:00.000Z'
            }
          ],
          matchId: 'match-1'
        },
        kind: 'history_loaded',
        status: 200
      }),
      loadReconnectSummary: vi.fn(),
      recoverFeedback: vi.fn()
    });

    await store.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    expect(store.getState().loadState).toBe('loaded');
    expect(store.getState().feedbackHistory).toHaveLength(1);

    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        deliveryMode: 'explicit_message',
        historyEntryId: 'history-2',
        stateVersion: 2
      })
    });

    expect(store.getState().latestExplicitFeedback?.historyEntryId).toBe('history-2');
    expect(store.getState().feedbackHistory).toHaveLength(2);
    expect(store.getState().stateVersion).toBe(2);

    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        deliveryMode: 'state_only',
        historyEntryId: 'history-3',
        stateVersion: 3
      })
    });

    expect(store.getState().latestExplicitFeedback?.historyEntryId).toBe('history-2');
    expect(store.getState().feedbackHistory).toHaveLength(3);
    expect(store.getState().stateVersion).toBe(3);

    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        deliveryMode: 'explicit_message',
        historyEntryId: 'history-3',
        stateVersion: 2
      })
    });
    expect(store.getState().staleVersionDrops).toBe(1);
  });

  it('keeps state unchanged for unrelated realtime events and duplicate history entries', () => {
    const store = createMatchPowerupFeedbackStore();

    const before = store.getState();
    store.applyRealtimeEvent({
      eventType: 'unknown_event' as never,
      payload: {} as never
    });
    expect(store.getState()).toBe(before);

    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        historyEntryId: 'history-dup',
        stateVersion: 1
      })
    });
    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        historyEntryId: 'history-dup',
        stateVersion: 2
      })
    });

    expect(
      store.getState().feedbackHistory.filter((entry) => entry.historyEntryId === 'history-dup')
    ).toHaveLength(1);
  });

  it('transitions to error when history cannot load or no session is available', async () => {
    const storeNoSession = createMatchPowerupFeedbackStore();
    await storeNoSession.loadHistory({
      matchId: 'match-1',
      session: null
    });
    expect(storeNoSession.getState().loadState).toBe('error');

    const storeErrorResult = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockResolvedValue({
        errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
        kind: 'error',
        message: 'Forbidden.',
        status: 403
      }),
      loadReconnectSummary: vi.fn(),
      recoverFeedback: vi.fn()
    });
    await storeErrorResult.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });
    expect(storeErrorResult.getState().loadState).toBe('error');

    const storeThrownError = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockRejectedValue(new Error('network down')),
      loadReconnectSummary: vi.fn(),
      recoverFeedback: vi.fn()
    });
    await storeThrownError.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });
    expect(storeThrownError.getState().loadState).toBe('error');
  });

  it('loads reconnect summaries and handles summary failures', async () => {
    const loadReconnectSummary = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          matchId: 'match-1',
          participantId: 'account:initiator',
          resyncStatus: 'complete',
          stateSnapshot: {},
          summaries: [
            {
              authoritativeStateVersion: 5,
              feedbackOutcomeId: 'feedback-5',
              historyEntryId: 'history-5',
              outcomeType: 'full_effect',
              participantId: 'account:initiator',
              powerupId: 'powerup-5',
              publishedAt: '2026-03-28T20:00:05.000Z',
              reconnectSummaryId: 'reconnect-5',
              summaryMessage: 'Recovered summary'
            }
          ]
        },
        kind: 'reconnect_loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
        kind: 'error',
        message: 'Forbidden.',
        status: 403
      })
      .mockRejectedValueOnce(new Error('reconnect fetch failed'));

    const store = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          matchId: 'match-1'
        },
        kind: 'history_loaded',
        status: 200
      }),
      loadReconnectSummary,
      recoverFeedback: vi.fn()
    });

    await store.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().reconnectSummaries).toHaveLength(1);
    expect(store.getState().stateVersion).toBe(5);

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');

    await store.loadReconnectSummary({
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');
  });

  it('recovers malformed feedback and handles recovery errors', async () => {
    const recoverFeedback = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          authoritativeStateVersion: 6,
          fallbackNoticeText:
            'A powerup outcome was received with incomplete details. The latest state was restored.',
          feedbackOutcomeId: 'feedback-6',
          outcomeType: 'fallback_recovered',
          refreshStatus: 'reconciled',
          stalePresentationCleared: true,
          stateSnapshot: {},
          summaryMessage: 'Corrected summary'
        },
        kind: 'recovery_loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        errorCode: 'MATCH_POWERUP_FEEDBACK_INVALID_REQUEST',
        kind: 'error',
        message: 'Invalid request',
        status: 400
      })
      .mockRejectedValueOnce(new Error('recovery fetch failed'));

    const store = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          matchId: 'match-1'
        },
        kind: 'history_loaded',
        status: 200
      }),
      loadReconnectSummary: vi.fn(),
      recoverFeedback
    });

    await store.recoverFeedback({
      failureReason: 'malformed_payload',
      feedbackOutcomeId: 'feedback-without-session',
      matchId: 'match-1'
    });
    expect(store.getState().fallbackNotice).toBeNull();

    await store.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });

    await store.recoverFeedback({
      failureReason: 'malformed_payload',
      feedbackOutcomeId: 'feedback-6',
      matchId: 'match-1'
    });
    expect(store.getState().fallbackNotice?.feedbackOutcomeId).toBe('feedback-6');
    expect(store.getState().stateVersion).toBe(6);

    await store.recoverFeedback({
      failureReason: 'incomplete_payload',
      feedbackOutcomeId: 'feedback-6',
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');

    await store.recoverFeedback({
      failureReason: 'incomplete_payload',
      feedbackOutcomeId: 'feedback-6',
      matchId: 'match-1'
    });
    expect(store.getState().loadState).toBe('error');
  });

  it('supports subscribe, unsubscribe, and dispose listener lifecycle', async () => {
    const listener = vi.fn();
    const store = createMatchPowerupFeedbackStore({
      loadHistory: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          matchId: 'match-1'
        },
        kind: 'history_loaded',
        status: 200
      }),
      loadReconnectSummary: vi.fn(),
      recoverFeedback: vi.fn()
    });

    const unsubscribe = store.subscribe(listener);
    await store.loadHistory({
      matchId: 'match-1',
      session: registeredSessionContext
    });
    expect(listener).toHaveBeenCalled();

    unsubscribe();
    const callsBeforeDispose = listener.mock.calls.length;
    store.dispose();
    store.applyRealtimeEvent({
      eventType: 'powerup_feedback',
      payload: createRealtimePayload({
        historyEntryId: 'history-after-dispose',
        stateVersion: 2
      })
    });
    expect(listener.mock.calls.length).toBe(callsBeforeDispose);
  });
});
