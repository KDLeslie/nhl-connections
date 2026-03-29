/* Purpose: Call UC-15 powerup feedback history, reconnect-summary, and fallback-recovery endpoints with participant-scoped headers. */

import { getJson, postJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';
import type {
  MatchPowerupFeedbackFailureReason,
  MatchPowerupFeedbackHistoryResponse,
  MatchPowerupFeedbackHistoryResult,
  MatchPowerupFeedbackRecoveryResponse,
  MatchPowerupFeedbackRecoveryResult,
  MatchPowerupFeedbackServiceError,
  MatchPowerupReconnectSummaryResponse,
  MatchPowerupReconnectSummaryResult
} from './matchPowerupFeedbackTypes';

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
): MatchPowerupFeedbackServiceError {
  return {
    errorCode: typeof payload.errorCode === 'string' ? payload.errorCode : undefined,
    kind: 'error',
    message: typeof payload.message === 'string' ? payload.message : fallbackMessage,
    status
  };
}

/**
 * Retrieve reviewable in-match powerup feedback history.
 */
export async function getMatchPowerupFeedbackHistory({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<MatchPowerupFeedbackHistoryResult> {
  const response = await getJson<MatchPowerupFeedbackHistoryResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/feedback/history`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as MatchPowerupFeedbackHistoryResponse,
      kind: 'history_loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to load powerup feedback history right now.'
  );
}

/**
 * Retrieve reconnect-time summaries for missed explicit feedback deliveries.
 */
export async function getMatchPowerupReconnectSummary({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<MatchPowerupReconnectSummaryResult> {
  const response = await getJson<MatchPowerupReconnectSummaryResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/feedback/reconnect-summary`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as MatchPowerupReconnectSummaryResponse,
      kind: 'reconnect_loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to load reconnect feedback summary right now.'
  );
}

/**
 * Request fallback recovery when a feedback payload cannot be safely rendered.
 */
export async function recoverMatchPowerupFeedback({
  failureReason,
  feedbackOutcomeId,
  matchId,
  sessionContext
}: {
  failureReason: MatchPowerupFeedbackFailureReason;
  feedbackOutcomeId: string;
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<MatchPowerupFeedbackRecoveryResult> {
  const response = await postJson<MatchPowerupFeedbackRecoveryResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/feedback/${encodeURIComponent(feedbackOutcomeId)}/recover`,
    {
      failureReason
    },
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as MatchPowerupFeedbackRecoveryResponse,
      kind: 'recovery_loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to recover powerup feedback details right now.'
  );
}
