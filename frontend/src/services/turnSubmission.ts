/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Provide typed UC-06 submit and disambiguation API helpers for turn submission UI. */
import { postJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';

export interface TurnSubmissionPayload {
  submissionId: string;
  submittedCanonicalPlayerId?: string;
  submittedPlayerText: string;
  turnId: string;
}

export interface TurnDisambiguationPayload {
  candidateId: string;
}

export interface AcceptedTurnSubmissionResult {
  canonicalPlayerId: string;
  chainEntryId?: string;
  kind: 'accepted';
  nextParticipantId: string | null;
  stateChanged: true;
  submissionId: string;
  turnAdvanced: boolean;
  validationStatus: 'accepted';
}

export interface AmbiguousTurnSubmissionResult {
  disambiguation: {
    candidates: Array<{
      birthYear: number;
      candidateId: string;
      displayName: string;
      position: string;
      seasonLabel: string;
      teamDisplayName: string;
    }>;
    expiresAt: string;
  };
  kind: 'ambiguous';
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
  validationStatus: 'ambiguous';
}

export interface RejectedTurnSubmissionResult {
  errors: Array<{
    message: string;
    nextStep?: string;
    priorChainEntryId?: string;
    priorOrderIndex?: number;
    reasonCode: string;
  }>;
  expectedTurnId?: string;
  kind: 'rejected';
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
  validationStatus: 'rejected' | 'rejected_no_evidence';
}

export interface UnavailableTurnSubmissionResult {
  kind: 'validation_unavailable';
  retryContext: {
    reasonCode: string;
    retryMode: 'auto_retry_then_manual' | 'manual_retry_allowed';
    stateExpectation: 'match_progress_unchanged';
  };
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
  validationStatus: 'validation_unavailable';
}

export interface RateLimitedTurnSubmissionResult {
  kind: 'rate_limited';
  rateLimit: {
    cooldownSeconds: number;
    currentCount: number;
    limit: number;
    retryAfterSeconds: number;
    scope: string;
    windowSeconds: number;
  };
  retryAfterSeconds: number;
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
  validationStatus: 'rate_limited';
}

export type TurnSubmissionResult =
  | AcceptedTurnSubmissionResult
  | AmbiguousTurnSubmissionResult
  | RejectedTurnSubmissionResult
  | RateLimitedTurnSubmissionResult
  | UnavailableTurnSubmissionResult;

function mapRejectedResponse(data: Record<string, unknown>): RejectedTurnSubmissionResult {
  type RejectedError = RejectedTurnSubmissionResult['errors'][number];
  const providedErrors = Array.isArray(data.errors) ? data.errors : [];
  const normalizedErrors: RejectedError[] = [];

  for (const error of providedErrors) {
    if (!error || typeof error !== 'object') {
      continue;
    }

    const normalizedError = error as Record<string, unknown>;
    const reasonCode =
      typeof normalizedError.reasonCode === 'string' && normalizedError.reasonCode.trim().length > 0
        ? normalizedError.reasonCode
        : (typeof data.errorCode === 'string' && data.errorCode) || 'turn_submission_unavailable';

    const nextError: RejectedError = {
      message:
        (typeof normalizedError.message === 'string' && normalizedError.message) ||
        (typeof data.message === 'string' && data.message) ||
        'Turn submission is unavailable for this match state. Please retry when the match is active.',
      reasonCode
    };

    if (typeof normalizedError.nextStep === 'string' && normalizedError.nextStep.trim().length > 0) {
      nextError.nextStep = normalizedError.nextStep;
    }
    if (
      typeof normalizedError.priorChainEntryId === 'string' &&
      normalizedError.priorChainEntryId.trim().length > 0
    ) {
      nextError.priorChainEntryId = normalizedError.priorChainEntryId;
    }
    if (typeof normalizedError.priorOrderIndex === 'number') {
      nextError.priorOrderIndex = normalizedError.priorOrderIndex;
    }

    normalizedErrors.push(nextError);
  }

  if (normalizedErrors.length === 0) {
    normalizedErrors.push({
      message:
        (typeof data.message === 'string' && data.message) ||
        'Turn submission is unavailable for this match state. Please retry when the match is active.',
      reasonCode:
        (typeof data.errorCode === 'string' && data.errorCode) || 'turn_submission_unavailable'
    });
  }

  return {
    errors: normalizedErrors,
    expectedTurnId:
      typeof data.expectedTurnId === 'string' && data.expectedTurnId.trim().length > 0
        ? data.expectedTurnId
        : undefined,
    kind: 'rejected',
    stateChanged: false,
    submissionId:
      typeof data.submissionId === 'string' && data.submissionId.trim().length > 0
        ? data.submissionId
        : 'submission-unavailable',
    turnAdvanced: false,
    validationStatus:
      data.validationStatus === 'rejected_no_evidence' ? 'rejected_no_evidence' : 'rejected'
  };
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

function mapTurnSubmissionResponse(
  status: number,
  data: TurnSubmissionResult | Record<string, unknown>
): TurnSubmissionResult {
  if (status === 202) {
    return {
      ...(data as AcceptedTurnSubmissionResult),
      kind: 'accepted',
      nextParticipantId: (data as AcceptedTurnSubmissionResult).nextParticipantId ?? null,
      validationStatus: 'accepted'
    };
  }

  if (status === 200) {
    return {
      ...(data as AmbiguousTurnSubmissionResult),
      kind: 'ambiguous',
      validationStatus: 'ambiguous'
    };
  }

  if (status === 409 || status === 422) {
    return mapRejectedResponse(data as Record<string, unknown>);
  }

  if (status === 503) {
    return {
      ...(data as UnavailableTurnSubmissionResult),
      kind: 'validation_unavailable',
      validationStatus: 'validation_unavailable'
    };
  }

  if (status === 429) {
    const payload = data as Partial<RateLimitedTurnSubmissionResult> & {
      retryAfterSeconds?: number;
      rateLimit?: Partial<RateLimitedTurnSubmissionResult['rateLimit']>;
      submissionId?: string;
    };

    return {
      kind: 'rate_limited',
      rateLimit: {
        cooldownSeconds: payload.rateLimit?.cooldownSeconds ?? 15,
        currentCount: payload.rateLimit?.currentCount ?? 0,
        limit: payload.rateLimit?.limit ?? 5,
        retryAfterSeconds:
          payload.rateLimit?.retryAfterSeconds ?? payload.retryAfterSeconds ?? 0,
        scope: payload.rateLimit?.scope ?? 'participant_match',
        windowSeconds: payload.rateLimit?.windowSeconds ?? 10
      },
      retryAfterSeconds: payload.retryAfterSeconds ?? payload.rateLimit?.retryAfterSeconds ?? 0,
      stateChanged: false,
      submissionId: payload.submissionId ?? 'submission-unavailable',
      turnAdvanced: false,
      validationStatus: 'rate_limited'
    };
  }

  if (status >= 400) {
    return mapRejectedResponse(data as Record<string, unknown>);
  }

  throw new Error('Unexpected turn submission response received from the server.');
}

export async function submitTurnSubmission(
  matchId: string,
  payload: TurnSubmissionPayload,
  sessionContext: MatchSessionContext
): Promise<TurnSubmissionResult> {
  const response = await postJson<TurnSubmissionResult>(
    `/api/matches/${matchId}/submissions`,
    payload,
    createMatchHeaders(sessionContext)
  );

  return mapTurnSubmissionResponse(response.status, response.data);
}

export async function resolveTurnSubmissionAmbiguity(
  matchId: string,
  submissionId: string,
  payload: TurnDisambiguationPayload,
  sessionContext: MatchSessionContext
): Promise<TurnSubmissionResult> {
  const response = await postJson<TurnSubmissionResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/resolve-ambiguity`,
    payload,
    createMatchHeaders(sessionContext)
  );

  return mapTurnSubmissionResponse(response.status, response.data);
}
