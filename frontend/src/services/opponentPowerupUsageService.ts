/* Purpose: Call UC-16 opponent usage review and reconnect endpoints with participant-scoped headers, and parse live usage events. */

import { getJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';
import type {
  OpponentPowerupReconnectSummaryResponse,
  OpponentPowerupReconnectSummaryResult,
  OpponentPowerupUsageRealtimeEvent,
  OpponentPowerupUsageReviewRecordsResponse,
  OpponentPowerupUsageReviewRecordsResult,
  OpponentPowerupUsageServiceError
} from './opponentPowerupUsageTypes';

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

function toServiceError(
  status: number,
  payload: Record<string, unknown>,
  fallbackMessage: string
): OpponentPowerupUsageServiceError {
  return {
    errorCode: typeof payload.errorCode === 'string' ? payload.errorCode : undefined,
    kind: 'error',
    message: typeof payload.message === 'string' ? payload.message : fallbackMessage,
    status
  };
}

/**
 * Load non-live review records for opponent usage outcomes.
 */
export async function getOpponentPowerupUsageReviewRecords({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<OpponentPowerupUsageReviewRecordsResult> {
  const response = await getJson<OpponentPowerupUsageReviewRecordsResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/opponent-usage/review-records`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as OpponentPowerupUsageReviewRecordsResponse,
      kind: 'review_records_loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to load opponent usage review records right now.'
  );
}

/**
 * Load reconnect-time summaries for missed opponent usage notices.
 */
export async function getOpponentPowerupReconnectSummary({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<OpponentPowerupReconnectSummaryResult> {
  const response = await getJson<OpponentPowerupReconnectSummaryResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/opponent-usage/reconnect-summary`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as OpponentPowerupReconnectSummaryResponse,
      kind: 'reconnect_loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to load opponent usage reconnect summary right now.'
  );
}

/**
 * Parse one realtime payload and return the typed event when valid.
 */
export function parseOpponentPowerupUsageRealtimeEvent(
  input: unknown
): OpponentPowerupUsageRealtimeEvent | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const candidate = input as {
    eventType?: unknown;
    payload?: unknown;
  };

  if (candidate.eventType !== 'opponent_powerup_usage') {
    return null;
  }

  if (!candidate.payload || typeof candidate.payload !== 'object') {
    return null;
  }

  return candidate as OpponentPowerupUsageRealtimeEvent;
}
