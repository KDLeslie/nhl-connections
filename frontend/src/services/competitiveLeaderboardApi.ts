/* Purpose: Map UC-29 competitive-leaderboard API responses into frontend-safe result unions. */
import { getJson } from './apiClient';
import type { ProfileSessionContext } from './profileApiClient';

export type CompetitiveLeaderboardScope = 'global' | 'regional' | 'seasonal';

export type CompetitiveLeaderboardSource =
  | 'page_open'
  | 'view_switch'
  | 'auto_retry'
  | 'manual_retry';

export interface CompetitiveLeaderboardEntry {
  currentElo: number;
  isRequestingPlayer: boolean;
  lossCount: number;
  playerId: string;
  playerName: string;
  rankPosition: number;
  winCount: number;
}

export interface CompetitiveLeaderboardOwnRankContext {
  contextState: 'highlighted_in_view' | 'separate_rank_summary' | 'unranked';
  rankPosition: number | null;
}

export interface CompetitiveLeaderboardFallbackView {
  qualifier: string | null;
  scope: CompetitiveLeaderboardScope;
}

export interface CompetitiveLeaderboardLoadedResult {
  emptyStateVisible: false;
  entries: CompetitiveLeaderboardEntry[];
  generatedAt: string;
  kind: 'loaded';
  ownRankContext?: CompetitiveLeaderboardOwnRankContext;
  panelState: 'loaded';
  qualifier: string | null;
  rankingPolicy: string;
  scope: CompetitiveLeaderboardScope;
  stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED';
  temporaryNoticeVisible: false;
}

export interface CompetitiveLeaderboardEmptyResult {
  availableFallbackViews: CompetitiveLeaderboardFallbackView[];
  emptyStateVisible: true;
  entries: [];
  generatedAt: string;
  kind: 'empty';
  ownRankContext?: CompetitiveLeaderboardOwnRankContext;
  panelState: 'empty';
  qualifier: string | null;
  rankingPolicy: string;
  scope: CompetitiveLeaderboardScope;
  stateMessageKey: 'COMPETITIVE_LEADERBOARD_EMPTY';
  temporaryNoticeVisible: false;
}

export interface CompetitiveLeaderboardTemporaryUnavailableResult {
  autoRetryScheduled: boolean;
  kind: 'temporary_unavailable';
  manualRetryAvailable: boolean;
  message: string;
  messageCode: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE';
  nextAutoRetrySeconds: number;
  panelState: 'temporary_unavailable';
  qualifier: string | null;
  retryable: true;
  scope: CompetitiveLeaderboardScope;
  stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE';
  status: 'temporary_unavailable';
}

export interface CompetitiveLeaderboardStaleSuppressedResult {
  errorCode: 'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED';
  kind: 'stale_suppressed';
  message: string;
  retryable: true;
  scope: CompetitiveLeaderboardScope;
  stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE';
}

export interface CompetitiveLeaderboardAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export type CompetitiveLeaderboardResult =
  | CompetitiveLeaderboardAccessDeniedResult
  | CompetitiveLeaderboardEmptyResult
  | CompetitiveLeaderboardLoadedResult
  | CompetitiveLeaderboardStaleSuppressedResult
  | CompetitiveLeaderboardTemporaryUnavailableResult;

/**
 * Build request headers for either registered or guest leaderboard viewers.
 */
function createHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Convert one view request into a query-string path.
 */
function createPath({
  scope,
  qualifier,
  source
}: {
  scope: CompetitiveLeaderboardScope;
  qualifier?: string | null;
  source: CompetitiveLeaderboardSource;
}) {
  const searchParams = new URLSearchParams({
    scope,
    source
  });

  if (typeof qualifier === 'string' && qualifier.trim()) {
    searchParams.set('qualifier', qualifier.trim());
  }

  return `/api/leaderboards/competitive?${searchParams.toString()}`;
}

/**
 * Retrieve one competitive-leaderboard view for the active user session.
 */
export async function getCompetitiveLeaderboardView({
  qualifier,
  scope,
  sessionContext,
  source
}: {
  qualifier?: string | null;
  scope: CompetitiveLeaderboardScope;
  sessionContext: ProfileSessionContext;
  source: CompetitiveLeaderboardSource;
}): Promise<CompetitiveLeaderboardResult> {
  const response = await getJson<Record<string, unknown>>(
    createPath({
      qualifier,
      scope,
      source
    }),
    createHeaders(sessionContext)
  );

  if (response.status === 200 && response.data.panelState === 'loaded') {
    return {
      ...(response.data as unknown as CompetitiveLeaderboardLoadedResult),
      kind: 'loaded'
    };
  }

  if (response.status === 200 && response.data.panelState === 'empty') {
    return {
      ...(response.data as unknown as CompetitiveLeaderboardEmptyResult),
      kind: 'empty'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as CompetitiveLeaderboardTemporaryUnavailableResult),
      kind: 'temporary_unavailable'
    };
  }

  if (response.status === 409) {
    return {
      ...(response.data as unknown as CompetitiveLeaderboardStaleSuppressedResult),
      kind: 'stale_suppressed'
    };
  }

  if (response.status === 400 || response.status === 401 || response.status === 403) {
    const denied = response.data as {
      errorCode?: string;
      message?: string;
    };

    return {
      errorCode: denied.errorCode ?? 'COMPETITIVE_LEADERBOARD_ACCESS_DENIED',
      kind: 'access_denied',
      message: denied.message ?? 'Competitive leaderboard access is currently unavailable.'
    };
  }

  throw new Error('Unexpected competitive-leaderboard response received from the server.');
}
