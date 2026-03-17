/* Purpose: Fetch and normalize UC-39 connection explanations for live accepted results and history review. */
import { getJson } from './apiClient';
import type { EvidenceSessionContext } from './connectionValidationApi';

export type ConnectionExplanationCompletenessStatus = 'complete' | 'incomplete';
export type ConnectionExplanationGameType = 'playoff' | 'regular_season';
export type ConnectionExplanationMissingField =
  | 'explanation_text'
  | 'game_type'
  | 'season'
  | 'team';

export interface PrimaryConnectionExplanation {
  completenessStatus: ConnectionExplanationCompletenessStatus;
  explanationText: string | null;
  gameType: ConnectionExplanationGameType | null;
  missingFields: ConnectionExplanationMissingField[];
  seasonLabel: string | null;
  teamDisplayName: string | null;
  teamId: string | null;
}

export interface SupportingConnectionExplanationRecord {
  explanationText: string | null;
  gameType: ConnectionExplanationGameType | null;
  seasonLabel: string | null;
  teamDisplayName: string | null;
  teamId: string | null;
}

export interface LiveAcceptedConnectionExplanation {
  acceptedPlayerId: string;
  additionalSupportingRecordCount: number;
  historyRecorded: boolean;
  nextTurnReady: boolean;
  participantAudience: 'all_active_participants';
  primaryExplanation: PrimaryConnectionExplanation;
  submissionId: string;
  transparencyWarning?: string;
  turnId?: string;
}

export interface ConnectionExplanationSupportingRecordsResponse {
  acceptedPlayerId: string;
  kind: 'supporting_records';
  primaryExplanation: Omit<PrimaryConnectionExplanation, 'missingFields'>;
  submissionId: string;
  supportingRecords: SupportingConnectionExplanationRecord[];
}

export interface ConnectionExplanationHistoryResponse {
  acceptedPlayerId: string;
  additionalSupportingRecordCount: number;
  kind: 'history';
  matchesLiveAcceptedSnapshot: boolean;
  primaryExplanation: PrimaryConnectionExplanation;
  submissionId: string;
  transparencyWarning?: string;
}

export interface ConnectionExplanationForbiddenResult {
  errorCode?: string;
  kind: 'forbidden';
  message: string;
}

export interface ConnectionExplanationNotFoundResult {
  errorCode?: string;
  kind: 'not_found';
  message: string;
}

export type ConnectionExplanationSupportingRecordsResult =
  | ConnectionExplanationForbiddenResult
  | ConnectionExplanationNotFoundResult
  | ConnectionExplanationSupportingRecordsResponse;

export type ConnectionExplanationHistoryResult =
  | ConnectionExplanationForbiddenResult
  | ConnectionExplanationHistoryResponse
  | ConnectionExplanationNotFoundResult;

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

function formatGameType(gameType: ConnectionExplanationGameType) {
  return gameType.replace('_', ' ');
}

function extractErrorDetails(responseData: unknown, fallbackMessage: string) {
  const errorCode =
    typeof responseData === 'object' &&
    responseData !== null &&
    'errorCode' in responseData &&
    typeof responseData.errorCode === 'string'
      ? responseData.errorCode
      : undefined;
  const message =
    typeof responseData === 'object' &&
    responseData !== null &&
    'message' in responseData &&
    typeof responseData.message === 'string'
      ? responseData.message
      : fallbackMessage;

  return {
    errorCode,
    message
  };
}

export function getAcceptedConnectionExplanation(result: {
  connectionExplanation?: LiveAcceptedConnectionExplanation;
  evidenceSummary: {
    gameType: ConnectionExplanationGameType;
    seasonLabel: string;
    teamDisplayName?: string | null;
    teamId: string;
  };
  submissionId: string;
}): LiveAcceptedConnectionExplanation {
  if (result.connectionExplanation) {
    return result.connectionExplanation;
  }

  const teamLabel = result.evidenceSummary.teamDisplayName ?? result.evidenceSummary.teamId;

  return {
    acceptedPlayerId: '',
    additionalSupportingRecordCount: 0,
    historyRecorded: true,
    nextTurnReady: true,
    participantAudience: 'all_active_participants',
    primaryExplanation: {
      completenessStatus: 'complete',
      explanationText: `Connection accepted: both players were teammates on ${teamLabel} during the ${result.evidenceSummary.seasonLabel} ${formatGameType(
        result.evidenceSummary.gameType
      )}.`,
      gameType: result.evidenceSummary.gameType,
      missingFields: [],
      seasonLabel: result.evidenceSummary.seasonLabel,
      teamDisplayName: result.evidenceSummary.teamDisplayName ?? null,
      teamId: result.evidenceSummary.teamId
    },
    submissionId: result.submissionId
  };
}

export async function getConnectionExplanationSupportingRecords(
  matchId: string,
  submissionId: string,
  sessionContext: EvidenceSessionContext
): Promise<ConnectionExplanationSupportingRecordsResult> {
  const response = await getJson<ConnectionExplanationSupportingRecordsResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/connection-explanations/supporting-records`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'supporting_records'
    } as ConnectionExplanationSupportingRecordsResponse;
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ...extractErrorDetails(
        response.data,
        'You are not allowed to review these connection explanation records.'
      ),
      kind: 'forbidden'
    };
  }

  if (response.status === 404) {
    return {
      ...extractErrorDetails(
        response.data,
        'No connection explanation exists for this submission.'
      ),
      kind: 'not_found'
    };
  }

  throw new Error(
    'Unexpected connection explanation supporting-records response received from the server.'
  );
}

export async function getConnectionExplanationHistory(
  matchId: string,
  submissionId: string,
  sessionContext: EvidenceSessionContext
): Promise<ConnectionExplanationHistoryResult> {
  const response = await getJson<ConnectionExplanationHistoryResult>(
    `/api/matches/${matchId}/history/${submissionId}/connection-explanation`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'history'
    } as ConnectionExplanationHistoryResponse;
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ...extractErrorDetails(
        response.data,
        'You are not allowed to review this connection explanation history.'
      ),
      kind: 'forbidden'
    };
  }

  if (response.status === 404) {
    return {
      ...extractErrorDetails(
        response.data,
        'No stored connection explanation history exists for this submission.'
      ),
      kind: 'not_found'
    };
  }

  throw new Error(
    'Unexpected connection explanation history response received from the server.'
  );
}
