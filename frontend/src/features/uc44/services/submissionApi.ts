/* Purpose: Provide UC-44 helpers for retry-status polling and cancel requests on submission-scoped routes. */

import { getJson, postJson } from '../../../services/apiClient';
import type { MatchSessionContext } from '../../../services/connectionValidationApi';
import {
  resolveTurnSubmissionAmbiguity,
  submitTurnSubmission,
  type SubmissionRetryStatusResult,
  type TurnDisambiguationPayload,
  type TurnSubmissionPayload,
  type TurnSubmissionResult
} from '../../../services/turnSubmission';

export interface SubmissionCancelResult {
  stateChanged: false;
  submissionId: string;
  validationPerformed: false;
  validationStatus: 'canceled';
}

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

export async function submitSubmission(
  matchId: string,
  payload: TurnSubmissionPayload,
  sessionContext: MatchSessionContext
): Promise<TurnSubmissionResult> {
  return submitTurnSubmission(matchId, payload, sessionContext);
}

export async function resolveSubmissionAmbiguity(
  matchId: string,
  submissionId: string,
  payload: TurnDisambiguationPayload,
  sessionContext: MatchSessionContext
): Promise<TurnSubmissionResult> {
  return resolveTurnSubmissionAmbiguity(matchId, submissionId, payload, sessionContext);
}

export async function getSubmissionRetryStatus(
  matchId: string,
  submissionId: string,
  sessionContext: MatchSessionContext
): Promise<SubmissionRetryStatusResult> {
  const response = await getJson<SubmissionRetryStatusResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/retry-status`,
    createMatchHeaders(sessionContext)
  );

  return response.data;
}

export async function cancelSubmission(
  matchId: string,
  submissionId: string,
  sessionContext: MatchSessionContext
): Promise<SubmissionCancelResult> {
  const response = await postJson<SubmissionCancelResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/cancel`,
    {},
    createMatchHeaders(sessionContext)
  );

  return response.data;
}
