/* Purpose: Track UC-027 participant-rating panel state, retry timers, and stale-request suppression for match surfaces. */
import {
  getMatchParticipantRatingsView,
  type MatchParticipantRatingItem,
  type MatchParticipantRatingPhase,
  type MatchParticipantRatingsAccessDeniedResult,
  type MatchParticipantRatingsLoadedResult,
  type MatchParticipantRatingsPartialSuccessResult,
  type MatchParticipantRatingsResult,
  type MatchParticipantRatingsSource,
  type MatchParticipantRatingsTemporaryUnavailableResult,
  type MatchParticipantRatingsVisibilityPolicy
} from '../../services/matchParticipantRatings/matchParticipantRatingsApiClient';
import type { MatchSessionContext } from '../../services/connectionValidationApi';

export interface MatchParticipantRosterEntry {
  displayName: string;
  participantId: string;
}

export type MatchParticipantRatingsPanelState =
  | 'access_denied'
  | 'idle'
  | 'loaded'
  | 'loading'
  | 'partial_success'
  | 'temporary_unavailable';

export interface MatchParticipantRatingsState {
  autoRetryScheduled: boolean;
  lastUpdatedAt: string | null;
  manualRetryAvailable: boolean;
  matchId: string | null;
  message: string | null;
  nextAutoRetrySeconds: number | null;
  panelState: MatchParticipantRatingsPanelState;
  participants: MatchParticipantRatingItem[];
  requestVersion: number;
  temporaryNoticeVisible: boolean;
  visibilityPolicy: MatchParticipantRatingsVisibilityPolicy | null;
}

interface MatchParticipantRatingsRequestContext {
  matchId: string;
  phase: MatchParticipantRatingPhase;
  sessionContext: MatchSessionContext | null;
}

function createAccessDeniedState(
  previous: MatchParticipantRatingsState,
  matchId: string,
  result: MatchParticipantRatingsAccessDeniedResult
): MatchParticipantRatingsState {
  return {
    ...previous,
    autoRetryScheduled: false,
    lastUpdatedAt: null,
    manualRetryAvailable: false,
    matchId,
    message: result.message,
    nextAutoRetrySeconds: null,
    panelState: 'access_denied',
    participants: [],
    temporaryNoticeVisible: false,
    visibilityPolicy: null
  };
}

function createTemporaryUnavailableState(
  previous: MatchParticipantRatingsState,
  result: MatchParticipantRatingsTemporaryUnavailableResult
): MatchParticipantRatingsState {
  return {
    ...previous,
    autoRetryScheduled: result.autoRetryScheduled,
    lastUpdatedAt: null,
    manualRetryAvailable: result.manualRetryAvailable,
    matchId: result.matchId,
    message: result.message,
    nextAutoRetrySeconds: result.nextAutoRetrySeconds,
    panelState: 'temporary_unavailable',
    participants: [],
    temporaryNoticeVisible: true,
    visibilityPolicy: null
  };
}

function createLoadedState(
  previous: MatchParticipantRatingsState,
  result: MatchParticipantRatingsLoadedResult
): MatchParticipantRatingsState {
  return {
    ...previous,
    autoRetryScheduled: false,
    lastUpdatedAt: result.generatedAt,
    manualRetryAvailable: false,
    matchId: result.matchId,
    message: null,
    nextAutoRetrySeconds: null,
    panelState: 'loaded',
    participants: result.participants,
    temporaryNoticeVisible: false,
    visibilityPolicy: result.visibilityPolicy
  };
}

function createPartialSuccessState(
  previous: MatchParticipantRatingsState,
  result: MatchParticipantRatingsPartialSuccessResult
): MatchParticipantRatingsState {
  return {
    ...previous,
    autoRetryScheduled: result.autoRetryScheduled,
    lastUpdatedAt: result.generatedAt,
    manualRetryAvailable: result.manualRetryAvailable,
    matchId: result.matchId,
    message: 'Some participant ratings are temporarily unavailable. We will keep retrying.',
    nextAutoRetrySeconds: result.nextAutoRetrySeconds,
    panelState: 'partial_success',
    participants: result.participants,
    temporaryNoticeVisible: true,
    visibilityPolicy: result.visibilityPolicy
  };
}

/**
 * Build the initial participant-rating UI state before any requests have started.
 */
export function createInitialMatchParticipantRatingsState(): MatchParticipantRatingsState {
  return {
    autoRetryScheduled: false,
    lastUpdatedAt: null,
    manualRetryAvailable: false,
    matchId: null,
    message: null,
    nextAutoRetrySeconds: null,
    panelState: 'idle',
    participants: [],
    requestVersion: 0,
    temporaryNoticeVisible: false,
    visibilityPolicy: null
  };
}

/**
 * Create a lightweight state container for match participant-rating flows.
 */
export function createMatchParticipantRatingsStore({
  loadView = getMatchParticipantRatingsView,
  setTimeoutImplementation = setTimeout,
  clearTimeoutImplementation = clearTimeout
}: {
  loadView?: (request: {
    matchId: string;
    phase: MatchParticipantRatingPhase;
    sessionContext: MatchSessionContext;
    source: MatchParticipantRatingsSource;
  }) => Promise<MatchParticipantRatingsResult>;
  setTimeoutImplementation?: typeof setTimeout;
  clearTimeoutImplementation?: typeof clearTimeout;
} = {}) {
  let state = createInitialMatchParticipantRatingsState();
  const listeners = new Set<(nextState: MatchParticipantRatingsState) => void>();
  let retryTimeout: ReturnType<typeof setTimeout> | null = null;
  let latestRequestContext: MatchParticipantRatingsRequestContext | null = null;

  function emit(nextState: MatchParticipantRatingsState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  function clearRetryTimeout() {
    if (retryTimeout !== null) {
      clearTimeoutImplementation(retryTimeout);
      retryTimeout = null;
    }
  }

  function scheduleRetry(result: MatchParticipantRatingsPartialSuccessResult | MatchParticipantRatingsTemporaryUnavailableResult) {
    clearRetryTimeout();

    const retryContext = latestRequestContext;
    if (
      result.autoRetryScheduled &&
      typeof result.nextAutoRetrySeconds === 'number' &&
      result.nextAutoRetrySeconds > 0 &&
      retryContext?.sessionContext
    ) {
      retryTimeout = setTimeoutImplementation(() => {
        void store.loadParticipantRatings({
          matchId: retryContext.matchId,
          phase: retryContext.phase,
          sessionContext: retryContext.sessionContext,
          source: 'auto_retry'
        });
      }, result.nextAutoRetrySeconds * 1000);
    }
  }

  const store = {
    dispose() {
      clearRetryTimeout();
      listeners.clear();
    },
    getState() {
      return state;
    },
    async loadParticipantRatings({
      matchId,
      phase,
      sessionContext,
      source
    }: {
      matchId: string;
      phase: MatchParticipantRatingPhase;
      sessionContext: MatchSessionContext | null;
      source: MatchParticipantRatingsSource;
    }) {
      latestRequestContext = {
        matchId,
        phase,
        sessionContext
      };

      if (!sessionContext) {
        emit(
          createAccessDeniedState(state, matchId, {
            errorCode: 'MATCH_PARTICIPANT_RATINGS_SESSION_REQUIRED',
            kind: 'access_denied',
            message: 'Log in or start a guest session to load participant ratings.'
          })
        );
        return state;
      }

      clearRetryTimeout();

      const requestVersion = state.requestVersion + 1;
      emit({
        ...state,
        autoRetryScheduled: false,
        manualRetryAvailable: false,
        matchId,
        message: null,
        nextAutoRetrySeconds: null,
        panelState: 'loading',
        participants: [],
        requestVersion,
        temporaryNoticeVisible: false,
        visibilityPolicy: null
      });

      try {
        const result = await loadView({
          matchId,
          phase,
          sessionContext,
          source
        });

        if (state.requestVersion !== requestVersion) {
          return state;
        }

        if (result.kind === 'loaded') {
          emit(createLoadedState(state, result));
          return state;
        }

        if (result.kind === 'partial_success') {
          scheduleRetry(result);
          emit(createPartialSuccessState(state, result));
          return state;
        }

        if (result.kind === 'temporary_unavailable') {
          scheduleRetry(result);
          emit(createTemporaryUnavailableState(state, result));
          return state;
        }

        emit(createAccessDeniedState(state, matchId, result));
        return state;
      } catch {
        if (state.requestVersion !== requestVersion) {
          return state;
        }

        emit({
          ...state,
          autoRetryScheduled: false,
          lastUpdatedAt: null,
          manualRetryAvailable: true,
          matchId,
          message: 'Participant ratings could not be loaded right now.',
          nextAutoRetrySeconds: null,
          panelState: 'temporary_unavailable',
          participants: [],
          temporaryNoticeVisible: true,
          visibilityPolicy: null
        });
        return state;
      }
    },
    async reloadAfterReconnect() {
      if (!latestRequestContext) {
        return state;
      }

      return store.loadParticipantRatings({
        ...latestRequestContext,
        source: 'reconnect_reload'
      });
    },
    async retry() {
      if (!latestRequestContext) {
        return state;
      }

      return store.loadParticipantRatings({
        ...latestRequestContext,
        source: 'manual_retry'
      });
    },
    subscribe(listener: (nextState: MatchParticipantRatingsState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };

  return store;
}
