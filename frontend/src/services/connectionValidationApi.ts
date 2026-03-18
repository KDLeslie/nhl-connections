/* Purpose: Map UC-35 submission and evidence-review HTTP responses into typed frontend result unions. */
import { getJson, postJson } from './apiClient';
import type { LiveAcceptedConnectionMetadata } from './connectionMetadataClient';

export interface RegisteredMatchSessionContext {
  participantId: string;
  playerType: 'registered_user';
  sessionId: string;
}

export interface GuestMatchSessionContext {
  guestSessionId: string;
  participantId: string;
  playerType: 'guest_user';
}

export interface AdminEvidenceSessionContext {
  participantId?: string;
  playerType: 'admin';
}

export type MatchSessionContext = GuestMatchSessionContext | RegisteredMatchSessionContext;
export type EvidenceSessionContext = AdminEvidenceSessionContext | MatchSessionContext;

export interface ConnectionSubmissionPayload {
  submissionId: string;
  submittedPlayerText: string;
  turnId: string;
}

export interface ValidationEvidenceSummary {
  evidenceSource: 'derived_from_nhl_game_records';
  gameType: 'playoff' | 'regular_season';
  seasonLabel: string;
  teamDisplayName?: string | null;
  teamId: string;
}

export interface AcceptedValidationResult {
  canonicalPlayerId: string;
  connectionExplanation?: import('./connectionExplanationClient').LiveAcceptedConnectionExplanation;
  connectionMetadata?: LiveAcceptedConnectionMetadata;
  evidenceSummary: ValidationEvidenceSummary;
  kind: 'accepted';
  stateChanged: true;
  submissionId: string;
  turnAdvanced: true;
}

export interface RejectedValidationResult {
  canonicalPlayerId: string | null;
  kind: 'rejected';
  message: string;
  reasonCode: 'no_qualifying_teammate_overlap';
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
}

export interface AmbiguousValidationResult {
  disambiguation: {
    candidates: Array<{
      canonicalPlayerId: string;
      displayName: string;
      normalizedName?: string;
    }>;
    expiresAt: string;
  };
  kind: 'ambiguous';
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
}

export interface ValidationUnavailableResult {
  kind: 'validation_unavailable';
  message: string;
  reasonCode: 'nhl_validation_temporarily_unavailable';
  retryContext: {
    retryMode: 'auto_retry_then_manual';
    stateExpectation: 'match_progress_unchanged';
  };
  stateChanged: false;
  submissionId: string;
  turnAdvanced: false;
}

export type ConnectionValidationResult =
  | AcceptedValidationResult
  | AmbiguousValidationResult
  | RejectedValidationResult
  | ValidationUnavailableResult;

export interface ValidationRealtimeEvent {
  canonicalPlayerId?: string | null;
  connectionExplanation?: import('./connectionExplanationClient').LiveAcceptedConnectionExplanation;
  connectionMetadata?: LiveAcceptedConnectionMetadata;
  disambiguation?: AmbiguousValidationResult['disambiguation'];
  evidenceSummary?: ValidationEvidenceSummary;
  errors?: Array<{
    message: string;
    reasonCode: string;
  }>;
  participantId: string;
  retryContext?: ValidationUnavailableResult['retryContext'];
  stateChanged: boolean;
  submissionId: string;
  turnAdvanced: boolean;
  validationStatus: 'accepted' | 'ambiguous' | 'rejected' | 'validation_unavailable';
}

export interface ValidationEvidenceReference {
  acceptedPlayerId: string;
  evidenceSource: 'derived_from_nhl_game_records';
  gameType: 'playoff' | 'regular_season';
  kind: 'evidence_reference';
  recordedAt: string;
  seasonLabel: string;
  submissionId: string;
  teamDisplayName: string | null;
  teamId: string;
  validationStatus: 'accepted';
}

export interface ValidationEvidenceForbiddenResult {
  errorCode?: string;
  kind: 'forbidden';
  message: string;
}

export interface ValidationEvidenceNotFoundResult {
  errorCode?: string;
  kind: 'not_found';
  message: string;
}

export type ValidationEvidenceReferenceResult =
  | ValidationEvidenceForbiddenResult
  | ValidationEvidenceNotFoundResult
  | ValidationEvidenceReference;

function getValidationEvidenceErrorDetails(
  responseData: ValidationEvidenceReferenceResult,
  fallbackMessage: string
): Pick<ValidationEvidenceForbiddenResult, 'errorCode' | 'message'> {
  if ('message' in responseData) {
    return {
      errorCode: responseData.errorCode,
      message: responseData.message
    };
  }

  return {
    message: fallbackMessage
  };
}

function createMatchHeaders(sessionContext: EvidenceSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-match-participant-id': sessionContext.participantId,
      'x-session-id': sessionContext.sessionId
    };
  }

  if (sessionContext.playerType === 'guest_user') {
    return {
      'x-guest-session-id': sessionContext.guestSessionId,
      'x-match-participant-id': sessionContext.participantId,
      'x-player-role': 'guest_user'
    };
  }

  return {
    ...(sessionContext.participantId
      ? {
          'x-match-participant-id': sessionContext.participantId
        }
      : {}),
    'x-player-role': 'admin'
  };
}

export function mapRealtimeValidationEvent(
  payload: ValidationRealtimeEvent
): ConnectionValidationResult {
  if (payload.validationStatus === 'accepted') {
    return {
      canonicalPlayerId: payload.canonicalPlayerId ?? '',
      connectionExplanation: payload.connectionExplanation,
      connectionMetadata: payload.connectionMetadata,
      evidenceSummary: payload.evidenceSummary ?? {
        evidenceSource: 'derived_from_nhl_game_records',
        gameType: 'regular_season',
        seasonLabel: '',
        teamId: ''
      },
      kind: 'accepted',
      stateChanged: true,
      submissionId: payload.submissionId,
      turnAdvanced: true
    };
  }

  if (payload.validationStatus === 'ambiguous') {
    return {
      disambiguation: payload.disambiguation ?? {
        candidates: [],
        expiresAt: ''
      },
      kind: 'ambiguous',
      stateChanged: false,
      submissionId: payload.submissionId,
      turnAdvanced: false
    };
  }

  if (payload.validationStatus === 'validation_unavailable') {
    return {
      kind: 'validation_unavailable',
      message:
        'NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.',
      reasonCode: 'nhl_validation_temporarily_unavailable',
      retryContext: payload.retryContext ?? {
        retryMode: 'auto_retry_then_manual',
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: payload.submissionId,
      turnAdvanced: false
    };
  }

  return {
    canonicalPlayerId: payload.canonicalPlayerId ?? null,
    kind: 'rejected',
    message:
      payload.errors?.[0]?.message ??
      'No qualifying NHL teammate overlap was found. Submit a different player name.',
    reasonCode: 'no_qualifying_teammate_overlap',
    stateChanged: false,
    submissionId: payload.submissionId,
    turnAdvanced: false
  };
}

export async function submitConnectionValidation(
  matchId: string,
  payload: ConnectionSubmissionPayload,
  sessionContext: MatchSessionContext
): Promise<ConnectionValidationResult> {
  const response = await postJson<ConnectionValidationResult>(
    `/api/matches/${matchId}/submissions`,
    payload,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 202) {
    return {
      ...response.data,
      kind: 'accepted'
    } as AcceptedValidationResult;
  }

  if (response.status === 409 || response.status === 422) {
    return {
      ...response.data,
      kind: 'rejected'
    } as RejectedValidationResult;
  }

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'ambiguous'
    } as AmbiguousValidationResult;
  }

  if (response.status === 503) {
    return {
      ...response.data,
      kind: 'validation_unavailable'
    } as ValidationUnavailableResult;
  }

  throw new Error('Unexpected connection validation response received from the server.');
}

export async function getValidationEvidenceReference(
  matchId: string,
  submissionId: string,
  sessionContext: EvidenceSessionContext
): Promise<ValidationEvidenceReferenceResult> {
  const response = await getJson<ValidationEvidenceReferenceResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/evidence-reference`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'evidence_reference'
    } as ValidationEvidenceReference;
  }

  if (response.status === 401 || response.status === 403) {
    const errorDetails = getValidationEvidenceErrorDetails(
      response.data,
      'You are not allowed to review this evidence reference.'
    );

    return {
      ...errorDetails,
      kind: 'forbidden'
    } as ValidationEvidenceForbiddenResult;
  }

  if (response.status === 404) {
    const errorDetails = getValidationEvidenceErrorDetails(
      response.data,
      'No evidence reference exists for this submission.'
    );

    return {
      ...errorDetails,
      kind: 'not_found'
    } as ValidationEvidenceNotFoundResult;
  }

  throw new Error('Unexpected validation evidence response received from the server.');
}
