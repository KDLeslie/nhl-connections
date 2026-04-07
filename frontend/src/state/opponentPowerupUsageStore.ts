/* Purpose: Manage UC-16 live opponent notices, reconnect summaries, and review-record loading for active match gameplay pages. */

import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  getOpponentPowerupReconnectSummary,
  getOpponentPowerupUsageReviewRecords
} from '../services/opponentPowerupUsageService';
import type {
  OpponentPowerupReconnectSummaryItem,
  OpponentPowerupUsageRealtimeEvent,
  OpponentPowerupUsageReviewRecord
} from '../services/opponentPowerupUsageTypes';

export type OpponentPowerupUsageLoadState = 'error' | 'idle' | 'loaded' | 'loading';

export interface OpponentPowerupFallbackNoticeState {
  effectSummary: string;
  headlineText: string;
  usageOutcomeId: string;
}

export interface OpponentPowerupUsageState {
  fallbackNotice: OpponentPowerupFallbackNoticeState | null;
  latestNotice: OpponentPowerupUsageRealtimeEvent['payload'] | null;
  loadState: OpponentPowerupUsageLoadState;
  matchId: string | null;
  orderedNotices: OpponentPowerupUsageRealtimeEvent['payload'][];
  participantId: string | null;
  reconnectSummaries: OpponentPowerupReconnectSummaryItem[];
  reviewRecords: OpponentPowerupUsageReviewRecord[];
  sequenceNumber: number;
  staleSequenceDrops: number;
}

/**
 * Create the initial UC-16 opponent usage state for a newly mounted gameplay page.
 */
export function createInitialOpponentPowerupUsageState(): OpponentPowerupUsageState {
  return {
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
  };
}

/**
 * Create the UC-16 opponent usage store.
 */
export function createOpponentPowerupUsageStore({
  loadReconnectSummary: loadReconnectSummaryRequest = getOpponentPowerupReconnectSummary,
  loadReviewRecords: loadReviewRecordsRequest = getOpponentPowerupUsageReviewRecords
}: {
  loadReconnectSummary?: typeof getOpponentPowerupReconnectSummary;
  loadReviewRecords?: typeof getOpponentPowerupUsageReviewRecords;
} = {}) {
  let state = createInitialOpponentPowerupUsageState();
  let sessionContext: MatchSessionContext | null = null;
  const listeners = new Set<(nextState: OpponentPowerupUsageState) => void>();

  function emit(nextState: OpponentPowerupUsageState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  function insertNotice(
    existing: OpponentPowerupUsageRealtimeEvent['payload'][],
    incoming: OpponentPowerupUsageRealtimeEvent['payload']
  ) {
    const deduped = existing.filter((notice) => notice.usageOutcomeId !== incoming.usageOutcomeId);
    deduped.push(incoming);
    deduped.sort((left, right) => left.sequenceNumber - right.sequenceNumber);
    return deduped;
  }

  return {
    applyRealtimeEvent(event: OpponentPowerupUsageRealtimeEvent) {
      if (event.eventType !== 'opponent_powerup_usage') {
        return state;
      }

      if (event.payload.sequenceNumber <= state.sequenceNumber) {
        emit({
          ...state,
          staleSequenceDrops: state.staleSequenceDrops + 1
        });
        return state;
      }

      const orderedNotices = insertNotice(state.orderedNotices, event.payload);
      emit({
        ...state,
        fallbackNotice:
          event.payload.presentationMode === 'text_fallback'
            ? {
                effectSummary: event.payload.effectSummary,
                headlineText: event.payload.headlineText,
                usageOutcomeId: event.payload.usageOutcomeId
              }
            : null,
        latestNotice: event.payload,
        orderedNotices,
        sequenceNumber: event.payload.sequenceNumber
      });

      return state;
    },

    dispose() {
      listeners.clear();
    },

    getState() {
      return state;
    },

    async loadReviewRecords({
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

      let response: Awaited<ReturnType<typeof loadReviewRecordsRequest>>;
      try {
        response = await loadReviewRecordsRequest({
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
        loadState: 'loaded',
        matchId: response.data.matchId,
        participantId: sessionContext.participantId,
        reviewRecords: response.data.entries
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
        sequenceNumber: Math.max(
          state.sequenceNumber,
          ...response.data.summaries.map((summary) => summary.sequenceNumber),
          0
        )
      });

      return state;
    },

    subscribe(listener: (nextState: OpponentPowerupUsageState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
