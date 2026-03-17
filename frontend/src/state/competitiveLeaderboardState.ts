/* Purpose: Track UC-29 leaderboard view state, own-rank context, and retry-safe stale suppression for frontend surfaces. */
import {
  getCompetitiveLeaderboardView,
  type CompetitiveLeaderboardAccessDeniedResult,
  type CompetitiveLeaderboardEmptyResult,
  type CompetitiveLeaderboardEntry,
  type CompetitiveLeaderboardFallbackView,
  type CompetitiveLeaderboardLoadedResult,
  type CompetitiveLeaderboardOwnRankContext,
  type CompetitiveLeaderboardResult,
  type CompetitiveLeaderboardScope,
  type CompetitiveLeaderboardSource,
  type CompetitiveLeaderboardStaleSuppressedResult,
  type CompetitiveLeaderboardTemporaryUnavailableResult
} from '../services/competitiveLeaderboardApi';
import type { ProfileSessionContext } from '../services/profileApiClient';

export interface CompetitiveLeaderboardViewSelection {
  qualifier: string | null;
  scope: CompetitiveLeaderboardScope;
}

export type CompetitiveLeaderboardPanelState =
  | 'access_denied'
  | 'empty'
  | 'idle'
  | 'loaded'
  | 'loading'
  | 'temporary_unavailable';

export interface CompetitiveLeaderboardState {
  activeView: CompetitiveLeaderboardViewSelection;
  autoRetryScheduled: boolean;
  availableFallbackViews: CompetitiveLeaderboardFallbackView[];
  emptyStateVisible: boolean;
  entries: CompetitiveLeaderboardEntry[];
  lastUpdatedAt: string | null;
  manualRetryAvailable: boolean;
  message: string | null;
  nextAutoRetrySeconds: number | null;
  ownRankContext: CompetitiveLeaderboardOwnRankContext | null;
  panelState: CompetitiveLeaderboardPanelState;
  rankingPolicy: string | null;
  requestVersion: number;
  stateMessageKey: string | null;
  temporaryNoticeVisible: boolean;
}

/**
 * Build the baseline leaderboard state before any requests have started.
 */
export function createInitialCompetitiveLeaderboardState(): CompetitiveLeaderboardState {
  return {
    activeView: {
      qualifier: null,
      scope: 'global'
    },
    autoRetryScheduled: false,
    availableFallbackViews: [],
    emptyStateVisible: false,
    entries: [],
    lastUpdatedAt: null,
    manualRetryAvailable: false,
    message: null,
    nextAutoRetrySeconds: null,
    ownRankContext: null,
    panelState: 'idle',
    rankingPolicy: null,
    requestVersion: 0,
    stateMessageKey: null,
    temporaryNoticeVisible: false
  };
}

/**
 * Create one lightweight state container for the competitive leaderboard page.
 */
export function createCompetitiveLeaderboardStore({
  loadView = getCompetitiveLeaderboardView
}: {
  loadView?: (request: {
    qualifier?: string | null;
    scope: CompetitiveLeaderboardScope;
    sessionContext: ProfileSessionContext;
    source: CompetitiveLeaderboardSource;
  }) => Promise<CompetitiveLeaderboardResult>;
} = {}) {
  let state = createInitialCompetitiveLeaderboardState();
  const listeners = new Set<(nextState: CompetitiveLeaderboardState) => void>();
  let retryTimeout: ReturnType<typeof setTimeout> | null = null;

  function emit(nextState: CompetitiveLeaderboardState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  function clearRetryTimeout() {
    if (retryTimeout !== null) {
      clearTimeout(retryTimeout);
      retryTimeout = null;
    }
  }

  function applyLoadedState(result: CompetitiveLeaderboardLoadedResult): CompetitiveLeaderboardState {
    clearRetryTimeout();

    return {
      ...state,
      autoRetryScheduled: false,
      availableFallbackViews: [],
      emptyStateVisible: false,
      entries: result.entries,
      lastUpdatedAt: result.generatedAt,
      manualRetryAvailable: false,
      message: null,
      nextAutoRetrySeconds: null,
      ownRankContext: result.ownRankContext ?? null,
      panelState: 'loaded',
      rankingPolicy: result.rankingPolicy,
      stateMessageKey: result.stateMessageKey,
      temporaryNoticeVisible: false
    };
  }

  function applyEmptyState(result: CompetitiveLeaderboardEmptyResult): CompetitiveLeaderboardState {
    clearRetryTimeout();

    return {
      ...state,
      autoRetryScheduled: false,
      availableFallbackViews: result.availableFallbackViews,
      emptyStateVisible: true,
      entries: [],
      lastUpdatedAt: result.generatedAt,
      manualRetryAvailable: false,
      message: null,
      nextAutoRetrySeconds: null,
      ownRankContext: result.ownRankContext ?? null,
      panelState: 'empty',
      rankingPolicy: result.rankingPolicy,
      stateMessageKey: result.stateMessageKey,
      temporaryNoticeVisible: false
    };
  }

  function applyTemporaryUnavailableState(
    result: CompetitiveLeaderboardTemporaryUnavailableResult,
    sessionContext: ProfileSessionContext
  ): CompetitiveLeaderboardState {
    clearRetryTimeout();

    if (result.autoRetryScheduled && result.nextAutoRetrySeconds > 0) {
      retryTimeout = setTimeout(() => {
        void store.loadLeaderboard(state.activeView, sessionContext, 'auto_retry');
      }, result.nextAutoRetrySeconds * 1000);
    }

    return {
      ...state,
      autoRetryScheduled: result.autoRetryScheduled,
      availableFallbackViews: [],
      emptyStateVisible: false,
      entries: [],
      lastUpdatedAt: null,
      manualRetryAvailable: result.manualRetryAvailable,
      message: result.message,
      nextAutoRetrySeconds: result.nextAutoRetrySeconds,
      ownRankContext: null,
      panelState: 'temporary_unavailable',
      rankingPolicy: null,
      stateMessageKey: result.stateMessageKey,
      temporaryNoticeVisible: true
    };
  }

  function applyAccessDeniedState(result: CompetitiveLeaderboardAccessDeniedResult): CompetitiveLeaderboardState {
    clearRetryTimeout();

    return {
      ...state,
      autoRetryScheduled: false,
      availableFallbackViews: [],
      emptyStateVisible: false,
      entries: [],
      lastUpdatedAt: null,
      manualRetryAvailable: false,
      message: result.message,
      nextAutoRetrySeconds: null,
      ownRankContext: null,
      panelState: 'access_denied',
      rankingPolicy: null,
      stateMessageKey: null,
      temporaryNoticeVisible: false
    };
  }

  function applyStaleSuppressedState(
    result: CompetitiveLeaderboardStaleSuppressedResult
  ): CompetitiveLeaderboardState {
    return {
      ...state,
      message: result.message,
      stateMessageKey: result.stateMessageKey
    };
  }

  const store = {
    dispose() {
      clearRetryTimeout();
      listeners.clear();
    },
    getState() {
      return state;
    },
    async loadLeaderboard(
      view: CompetitiveLeaderboardViewSelection,
      sessionContext: ProfileSessionContext | null,
      source: CompetitiveLeaderboardSource = 'page_open'
    ) {
      if (!sessionContext) {
        const deniedState = applyAccessDeniedState({
          errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_REQUIRED',
          kind: 'access_denied',
          message: 'Log in or start a guest session to view the competitive leaderboard.'
        });

        emit({
          ...deniedState,
          activeView: view
        });
        return state;
      }

      const requestVersion = state.requestVersion + 1;
      emit({
        ...state,
        activeView: view,
        message: null,
        panelState: 'loading',
        requestVersion,
        stateMessageKey: null
      });

      try {
        const result = await loadView({
          qualifier: view.qualifier,
          scope: view.scope,
          sessionContext,
          source
        });

        if (state.requestVersion !== requestVersion) {
          return state;
        }

        if (result.kind === 'loaded') {
          emit(applyLoadedState(result));
          return state;
        }

        if (result.kind === 'empty') {
          emit(applyEmptyState(result));
          return state;
        }

        if (result.kind === 'temporary_unavailable') {
          emit(applyTemporaryUnavailableState(result, sessionContext));
          return state;
        }

        if (result.kind === 'stale_suppressed') {
          emit(applyStaleSuppressedState(result));
          return state;
        }

        emit(applyAccessDeniedState(result));
        return state;
      } catch {
        if (state.requestVersion !== requestVersion) {
          return state;
        }

        emit(
          applyAccessDeniedState({
            errorCode: 'COMPETITIVE_LEADERBOARD_ACCESS_DENIED',
            kind: 'access_denied',
            message: 'Competitive leaderboard could not be loaded right now.'
          })
        );
        return state;
      }
    },
    async retry(sessionContext: ProfileSessionContext | null) {
      return store.loadLeaderboard(state.activeView, sessionContext, 'manual_retry');
    },
    async selectView(
      view: CompetitiveLeaderboardViewSelection,
      sessionContext: ProfileSessionContext | null
    ) {
      return store.loadLeaderboard(view, sessionContext, 'view_switch');
    },
    subscribe(listener: (nextState: CompetitiveLeaderboardState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };

  return store;
}
