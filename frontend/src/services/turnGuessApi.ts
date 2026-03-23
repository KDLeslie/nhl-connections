/* Purpose: Provide UC-07 turn-guess API helpers for repeated submissions, rate limits, and timer-bound outcomes. */
import { postJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';

export interface TurnGuessPayload {
  inputText: string;
}

export interface TurnGuessAcceptedResult {
  attemptId: string;
  kind: 'accepted';
  reason: null;
  serverTimestamp: string;
  status: 'accepted';
  warningType: null;
}

export interface TurnGuessRejectedResult {
  attemptId: string;
  kind: 'rejected';
  reason: string;
  serverTimestamp: string;
  status: 'rejected';
  warningType: string | null;
}

export interface TurnGuessRateLimitedResult {
  attemptId: string;
  cooldownUntil: string;
  kind: 'rate_limited';
  message: string;
  serverTimestamp: string;
  status: 'rate_limited';
}

export type TurnGuessResult =
  | TurnGuessAcceptedResult
  | TurnGuessRateLimitedResult
  | TurnGuessRejectedResult;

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

function mapTurnGuessResult(status: number, data: Record<string, unknown>): TurnGuessResult {
  const attemptId =
    typeof data.attemptId === 'string' && data.attemptId.trim().length > 0
      ? data.attemptId
      : 'turn-attempt-unknown';
  const serverTimestamp =
    typeof data.serverTimestamp === 'string' && data.serverTimestamp.trim().length > 0
      ? data.serverTimestamp
      : new Date(0).toISOString();

  if (status === 429 || data.status === 'rate_limited') {
    return {
      attemptId,
      cooldownUntil:
        typeof data.cooldownUntil === 'string' && data.cooldownUntil.trim().length > 0
          ? data.cooldownUntil
          : serverTimestamp,
      kind: 'rate_limited',
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Too many guesses in a short time. Please wait for cooldown before retrying.',
      serverTimestamp,
      status: 'rate_limited'
    };
  }

  if (data.status === 'accepted') {
    return {
      attemptId,
      kind: 'accepted',
      reason: null,
      serverTimestamp,
      status: 'accepted',
      warningType: null
    };
  }

  return {
    attemptId,
    kind: 'rejected',
    reason:
      typeof data.reason === 'string' && data.reason.trim().length > 0
        ? data.reason
        : 'Submission rejected.',
    serverTimestamp,
    status: 'rejected',
    warningType:
      typeof data.warningType === 'string' && data.warningType.trim().length > 0
        ? data.warningType
        : null
  };
}

export async function submitTurnGuess(
  matchId: string,
  turnId: string,
  payload: TurnGuessPayload,
  sessionContext: MatchSessionContext
): Promise<TurnGuessResult> {
  const response = await postJson<Record<string, unknown>>(
    `/api/matches/${matchId}/turns/${turnId}/guesses`,
    payload,
    createMatchHeaders(sessionContext)
  );

  return mapTurnGuessResult(response.status, response.data);
}
