/* Purpose: Provide typed UC-10 timeout resolution and timer-resync HTTP clients for frontend match views. */
import { getJson, postJson } from '../apiClient';
import type { MatchSessionContext } from '../connectionValidationApi';
import type {
  TimeoutResyncSnapshot,
  TimeoutResultViewState
} from './timeoutViewState';

function createMatchHeaders(sessionContext: MatchSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-match-participant-id': sessionContext.participantId,
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-match-participant-id': sessionContext.participantId,
    'x-player-role': 'guest_user'
  };
}

function buildQueryString(query: { turnId?: string }) {
  const searchParams = new URLSearchParams();
  if (typeof query.turnId === 'string' && query.turnId.trim().length > 0) {
    searchParams.set('turnId', query.turnId.trim());
  }

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

export interface TimeoutResolutionResponse extends TimeoutResultViewState {
  idempotencyKey: string;
  wasDuplicate: boolean;
}

/**
 * Resolve timeout for the provided match turn.
 */
export async function resolveMatchTimeout(
  matchId: string,
  sessionContext: MatchSessionContext,
  options: { turnId?: string } = {}
): Promise<TimeoutResolutionResponse> {
  const response = await postJson<TimeoutResolutionResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/timeout`,
    {
      ...(options.turnId ? { turnId: options.turnId } : {})
    },
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to resolve timeout.');
}

/**
 * Read the latest timeout result for one match and optional turn scope.
 */
export async function getMatchTimeoutResult(
  matchId: string,
  sessionContext: MatchSessionContext,
  options: { turnId?: string } = {}
): Promise<TimeoutResultViewState> {
  const response = await getJson<TimeoutResultViewState>(
    `/api/matches/${encodeURIComponent(matchId)}/timeout${buildQueryString(options)}`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to load timeout result.');
}

/**
 * Request an authoritative timer-resync snapshot for timeout drift recovery.
 */
export async function getMatchTimeoutResync(
  matchId: string,
  sessionContext: MatchSessionContext,
  options: { turnId?: string } = {}
): Promise<TimeoutResyncSnapshot> {
  const response = await getJson<TimeoutResyncSnapshot>(
    `/api/matches/${encodeURIComponent(matchId)}/timeout/resync${buildQueryString(options)}`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to resync timeout state.');
}
