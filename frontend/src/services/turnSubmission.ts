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
    blockedPlayerName?: string;
    blockingOpponentDisplayName?: string;
    canonicalPlayerId?: string | null;
    message: string;
    nextStep?: string;
    nextStepClass?: string;
    priorChainEntryId?: string;
    priorOrderIndex?: number;
    reasonCategory?: string;
    reasonCode: string;
  }>;
  dismissalTimerRestarted?: boolean;
  expectedTurnId?: string;
  kind: 'rejected';
  messageAutoDismissSeconds?: number;
  messageGroupId?: string;
  replacedPriorMessageGroup?: boolean;
  replacedPriorMessageGroupId?: string | null;
  stateChanged: false;
  submissionId: string;
  timerBehavior?: 'running_unchanged';
  turnAdvanced: false;
  validationStatus: 'rejected' | 'rejected_no_evidence';
}

export interface UnavailableTurnSubmissionResult {
  dismissalTimerRestarted?: boolean;
  kind: 'validation_unavailable';
  message?: string;
  messageAutoDismissSeconds?: number;
  messageGroupId?: string;
  reasonCode?: string;
  replacedPriorMessageGroup?: boolean;
  replacedPriorMessageGroupId?: string | null;
  retryContext: {
    autoRetryDeadlineAt?: string;
    autoRetryStartedAt?: string;
    autoRetryWindowSeconds?: number;
    boundaryInclusiveMs?: number;
    guidanceMessage?: string;
    manualRetryRequired?: boolean;
    manualRetryStartsWhenElapsedMsGt?: number;
    reasonCode: string;
    retryMode: 'auto_retry_then_manual' | 'manual_retry_allowed';
    retryWindowRemainingMs?: number | null;
    retryWindowRemainingSeconds?: number | null;
    stateExpectation: 'match_progress_unchanged';
  };
  stateChanged: false;
  submissionId: string;
  timerBehavior?: 'running_unchanged';
  turnAdvanced: false;
  validationStatus: 'validation_unavailable';
}

export interface SubmissionRetryStatusResult {
  boundaryInclusiveMs: number;
  manualRetryRequired: boolean;
  manualRetryStartsWhenElapsedMsGt: number;
  retryWindowRemainingMs: number | null;
  retryWindowRemainingSeconds: number | null;
  submissionId: string;
  validationStatus: 'ready_for_manual_retry' | 'recovered' | 'retrying' | 'validation_unavailable';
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
      typeof normalizedError.nextStepClass === 'string' &&
      normalizedError.nextStepClass.trim().length > 0
    ) {
      nextError.nextStepClass = normalizedError.nextStepClass;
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
    if (
      typeof normalizedError.reasonCategory === 'string' &&
      normalizedError.reasonCategory.trim().length > 0
    ) {
      nextError.reasonCategory = normalizedError.reasonCategory;
    }
    if (
      typeof normalizedError.blockedPlayerName === 'string' &&
      normalizedError.blockedPlayerName.trim().length > 0
    ) {
      nextError.blockedPlayerName = normalizedError.blockedPlayerName;
    }
    if (
      typeof normalizedError.blockingOpponentDisplayName === 'string' &&
      normalizedError.blockingOpponentDisplayName.trim().length > 0
    ) {
      nextError.blockingOpponentDisplayName = normalizedError.blockingOpponentDisplayName;
    }
    if (
      typeof normalizedError.canonicalPlayerId === 'string' ||
      normalizedError.canonicalPlayerId === null
    ) {
      nextError.canonicalPlayerId = normalizedError.canonicalPlayerId as string | null;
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
    dismissalTimerRestarted: data.dismissalTimerRestarted === true,
    messageAutoDismissSeconds:
      typeof data.messageAutoDismissSeconds === 'number' ? data.messageAutoDismissSeconds : undefined,
    messageGroupId:
      typeof data.messageGroupId === 'string' && data.messageGroupId.trim().length > 0
        ? data.messageGroupId
        : undefined,
    replacedPriorMessageGroup: data.replacedPriorMessageGroup === true,
    replacedPriorMessageGroupId:
      typeof data.replacedPriorMessageGroupId === 'string'
        ? data.replacedPriorMessageGroupId
        : data.replacedPriorMessageGroupId === null
          ? null
          : undefined,
    stateChanged: false,
    submissionId:
      typeof data.submissionId === 'string' && data.submissionId.trim().length > 0
        ? data.submissionId
        : 'submission-unavailable',
    timerBehavior: data.timerBehavior === 'running_unchanged' ? 'running_unchanged' : undefined,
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
    const unavailable = data as UnavailableTurnSubmissionResult;
    return {
      ...unavailable,
      dismissalTimerRestarted: unavailable.dismissalTimerRestarted === true,
      kind: 'validation_unavailable',
      messageGroupId:
        typeof unavailable.messageGroupId === 'string' && unavailable.messageGroupId.trim().length > 0
          ? unavailable.messageGroupId
          : undefined,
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
