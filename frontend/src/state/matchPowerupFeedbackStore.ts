/* Purpose: Manage UC-15 live feedback, reconnect-summary, history, and fallback-recovery state for the active match view. */

import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  getMatchPowerupFeedbackHistory,
  getMatchPowerupReconnectSummary,
  recoverMatchPowerupFeedback
} from '../services/matchPowerupFeedbackService';
import type {
  MatchPowerupFeedbackFailureReason,
  MatchPowerupFeedbackHistoryEntry,
  MatchPowerupFeedbackRealtimeEvent,
  MatchPowerupReconnectSummaryItem
} from '../services/matchPowerupFeedbackTypes';

export type MatchPowerupFeedbackLoadState = 'error' | 'idle' | 'loaded' | 'loading';

export interface MatchPowerupFallbackNoticeState {
  fallbackNoticeText: string;
  feedbackOutcomeId: string;
  summaryMessage: string;
}

export interface MatchPowerupFeedbackState {
  fallbackNotice: MatchPowerupFallbackNoticeState | null;
  feedbackHistory: MatchPowerupFeedbackHistoryEntry[];
  latestExplicitFeedback: MatchPowerupFeedbackRealtimeEvent['payload'] | null;
  loadState: MatchPowerupFeedbackLoadState;
  matchId: string | null;
  participantId: string | null;
  reconnectSummaries: MatchPowerupReconnectSummaryItem[];
  staleVersionDrops: number;
  stateVersion: number;
}

/**
 * Create the initial UC-15 feedback state for a newly mounted match page.
 */
export function createInitialMatchPowerupFeedbackState(): MatchPowerupFeedbackState {
  return {
    fallbackNotice: null,
    feedbackHistory: [],
    latestExplicitFeedback: null,
    loadState: 'idle',
    matchId: null,
    participantId: null,
    reconnectSummaries: [],
    staleVersionDrops: 0,
    stateVersion: 0
  };
}

/**
 * Create the UC-15 feedback store.
 */
export function createMatchPowerupFeedbackStore({
  loadHistory: loadHistoryRequest = getMatchPowerupFeedbackHistory,
  loadReconnectSummary: loadReconnectSummaryRequest = getMatchPowerupReconnectSummary,
  recoverFeedback: recoverFeedbackRequest = recoverMatchPowerupFeedback
}: {
  loadHistory?: typeof getMatchPowerupFeedbackHistory;
  loadReconnectSummary?: typeof getMatchPowerupReconnectSummary;
  recoverFeedback?: typeof recoverMatchPowerupFeedback;
} = {}) {
  let state = createInitialMatchPowerupFeedbackState();
  let sessionContext: MatchSessionContext | null = null;
  const listeners = new Set<(nextState: MatchPowerupFeedbackState) => void>();

  function emit(nextState: MatchPowerupFeedbackState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  function formatPowerupLabel(powerupId: string) {
    if (powerupId === 'skip') {
      return 'Skip';
    }

    if (powerupId === 'double_down') {
      return 'Double Down';
    }

    if (powerupId === 'list_teams') {
      return 'List Teams';
    }

    if (powerupId === 'steal') {
      return 'Steal';
    }

    if (powerupId === 'block') {
      return 'Block';
    }

    if (powerupId === 'speed_up') {
      return 'Speed Up';
    }

    if (powerupId === 'add_time') {
      return 'Add Time';
    }

    return powerupId;
  }

  function buildFallbackSummary(eventPayload: MatchPowerupFeedbackRealtimeEvent['payload']) {
    const changedAreas: string[] = [];
    if (eventPayload.affectedView.turnStateChanged) {
      changedAreas.push('turn flow');
    }
    if (eventPayload.affectedView.timerStateChanged) {
      changedAreas.push('timer');
    }
    if (eventPayload.affectedView.chainStateChanged) {
      changedAreas.push('chain');
    }
    if (eventPayload.affectedView.availableActionsChanged) {
      changedAreas.push('available actions');
    }

    const powerupLabel = formatPowerupLabel(eventPayload.powerupId);
    if (changedAreas.length === 0) {
      return `${powerupLabel} was used.`;
    }

    return `${powerupLabel} was used. It changed ${changedAreas.join(', ')}.`;
  }

  function upsertHistoryEntryFromEvent(eventPayload: MatchPowerupFeedbackRealtimeEvent['payload']) {
    const existing = state.feedbackHistory.find(
      (entry) => entry.historyEntryId === eventPayload.historyEntryId
    );
    if (existing) {
      return state.feedbackHistory;
    }

    const summary = [eventPayload.headlineMessage, eventPayload.effectSummary]
      .filter((value): value is string => typeof value === 'string' && value.length > 0)
      .join(' ')
      .trim();

    const nextEntry: MatchPowerupFeedbackHistoryEntry = {
      feedbackOutcomeId: eventPayload.feedbackOutcomeId,
      historyEntryId: eventPayload.historyEntryId,
      historySummary: summary.length > 0 ? summary : buildFallbackSummary(eventPayload),
      initiatingParticipantId: eventPayload.initiatingParticipantId,
      matchId: eventPayload.matchId,
      outcomeType: eventPayload.outcomeType,
      powerupId: eventPayload.powerupId,
      recordedAt: eventPayload.publishedAt
    };

    return [...state.feedbackHistory, nextEntry];
  }

  return {
    applyRealtimeEvent(event: MatchPowerupFeedbackRealtimeEvent) {
      if (event.eventType !== 'powerup_feedback') {
        return state;
      }

      if (event.payload.authoritativeStateVersion <= state.stateVersion) {
        emit({
          ...state,
          staleVersionDrops: state.staleVersionDrops + 1
        });
        return state;
      }

      const feedbackHistory = upsertHistoryEntryFromEvent(event.payload);
      emit({
        ...state,
        feedbackHistory,
        latestExplicitFeedback:
          event.payload.deliveryMode === 'explicit_message'
            ? event.payload
            : state.latestExplicitFeedback,
        staleVersionDrops: state.staleVersionDrops,
        stateVersion: event.payload.authoritativeStateVersion
      });

      return state;
    },

    dispose() {
      listeners.clear();
    },

    getState() {
      return state;
    },

    async loadHistory({
      matchId,
      session
    }: {
      matchId: string;
      session: MatchSessionContext | null;
    }) {
      sessionContext = session;

      if (!sessionContext) {
        emit({
          ...state,
          loadState: 'error',
          matchId,
          participantId: null
        });
        return state;
      }

      emit({
        ...state,
        loadState: 'loading',
        matchId,
        participantId: sessionContext.participantId
      });

      let response: Awaited<ReturnType<typeof loadHistoryRequest>>;
      try {
        response = await loadHistoryRequest({
          matchId,
          sessionContext
        });
      } catch {
        emit({
          ...state,
          loadState: 'error',
          matchId,
          participantId: sessionContext.participantId
        });
        return state;
      }

      if (response.kind === 'error') {
        emit({
          ...state,
          loadState: 'error',
          matchId,
          participantId: sessionContext.participantId
        });
        return state;
      }

      emit({
        ...state,
        feedbackHistory: response.data.entries,
        loadState: 'loaded',
        matchId: response.data.matchId,
        participantId: sessionContext.participantId
      });

      return state;
    },

    async loadReconnectSummary({ matchId }: { matchId: string }) {
      if (!sessionContext) {
        return state;
      }

      let response: Awaited<ReturnType<typeof loadReconnectSummaryRequest>>;
      try {
        response = await loadReconnectSummaryRequest({
          matchId,
          sessionContext
        });
      } catch {
        emit({
          ...state,
          loadState: 'error'
        });
        return state;
      }

      if (response.kind === 'error') {
        emit({
          ...state,
          loadState: 'error'
        });
        return state;
      }

      emit({
        ...state,
        loadState: 'loaded',
        reconnectSummaries: response.data.summaries,
        stateVersion: Math.max(
          state.stateVersion,
          ...response.data.summaries.map((summary) => summary.authoritativeStateVersion),
          0
        )
      });

      return state;
    },

    async recoverFeedback({
      failureReason,
      feedbackOutcomeId,
      matchId
    }: {
      failureReason: MatchPowerupFeedbackFailureReason;
      feedbackOutcomeId: string;
      matchId: string;
    }) {
      if (!sessionContext) {
        return state;
      }

      let response: Awaited<ReturnType<typeof recoverFeedbackRequest>>;
      try {
        response = await recoverFeedbackRequest({
          failureReason,
          feedbackOutcomeId,
          matchId,
          sessionContext
        });
      } catch {
        emit({
          ...state,
          loadState: 'error'
        });
        return state;
      }

      if (response.kind === 'error') {
        emit({
          ...state,
          loadState: 'error'
        });
        return state;
      }

      emit({
        ...state,
        fallbackNotice: {
          fallbackNoticeText: response.data.fallbackNoticeText,
          feedbackOutcomeId: response.data.feedbackOutcomeId,
          summaryMessage: response.data.summaryMessage
        },
        stateVersion: Math.max(state.stateVersion, response.data.authoritativeStateVersion)
      });

      return state;
    },

    subscribe(listener: (nextState: MatchPowerupFeedbackState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
