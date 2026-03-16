/* Purpose: Fetch and normalize UC-36 connection metadata for live accepted results and history review. */
import { getJson } from './apiClient';
import type { EvidenceSessionContext } from './connectionValidationApi';

export type ConnectionMetadataCompletenessStatus = 'complete' | 'incomplete';
export type ConnectionMetadataGameType = 'playoff' | 'regular_season';
export type ConnectionMetadataMissingField = 'game_type' | 'season' | 'team';

export interface PrimaryConnectionMetadata {
  completenessStatus: ConnectionMetadataCompletenessStatus;
  gameType: ConnectionMetadataGameType | null;
  missingFields: ConnectionMetadataMissingField[];
  seasonLabel: string | null;
  teamDisplayName: string | null;
  teamId: string | null;
}

export interface AlternateConnectionMetadata {
  gameType: ConnectionMetadataGameType;
  seasonLabel: string;
  teamDisplayName: string | null;
  teamId: string;
}

export interface LiveAcceptedConnectionMetadata {
  acceptedPlayerId: string;
  alternateContextCount: number;
  historyRecorded: boolean;
  participantAudience: 'all_active_participants';
  primaryMetadata: PrimaryConnectionMetadata;
  submissionId: string;
  transparencyNotice?: string;
  turnId?: string;
}

export interface ConnectionMetadataContextsResponse {
  acceptedPlayerId: string;
  alternateContexts: AlternateConnectionMetadata[];
  kind: 'contexts';
  primaryMetadata: Omit<PrimaryConnectionMetadata, 'missingFields'>;
  submissionId: string;
}

export interface ConnectionMetadataHistoryResponse {
  acceptedPlayerId: string;
  alternateContextCount: number;
  kind: 'history';
  matchesLiveAcceptedSnapshot: boolean;
  primaryMetadata: PrimaryConnectionMetadata;
  submissionId: string;
  transparencyNotice?: string;
}

export interface ConnectionMetadataForbiddenResult {
  errorCode?: string;
  kind: 'forbidden';
  message: string;
}

export interface ConnectionMetadataNotFoundResult {
  errorCode?: string;
  kind: 'not_found';
  message: string;
}

export type ConnectionMetadataContextsResult =
  | ConnectionMetadataContextsResponse
  | ConnectionMetadataForbiddenResult
  | ConnectionMetadataNotFoundResult;
export type ConnectionMetadataHistoryResult =
  | ConnectionMetadataForbiddenResult
  | ConnectionMetadataHistoryResponse
  | ConnectionMetadataNotFoundResult;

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

export function getAcceptedConnectionMetadata(result: {
  connectionMetadata?: LiveAcceptedConnectionMetadata;
  evidenceSummary: {
    gameType: ConnectionMetadataGameType;
    seasonLabel: string;
    teamDisplayName?: string | null;
    teamId: string;
  };
  submissionId: string;
}): LiveAcceptedConnectionMetadata {
  if (result.connectionMetadata) {
    return result.connectionMetadata;
  }

  return {
    acceptedPlayerId: '',
    alternateContextCount: 0,
    historyRecorded: true,
    participantAudience: 'all_active_participants',
    primaryMetadata: {
      completenessStatus: 'complete',
      gameType: result.evidenceSummary.gameType,
      missingFields: [],
      seasonLabel: result.evidenceSummary.seasonLabel,
      teamDisplayName: result.evidenceSummary.teamDisplayName ?? null,
      teamId: result.evidenceSummary.teamId
    },
    submissionId: result.submissionId
  };
}

export async function getConnectionMetadataContexts(
  matchId: string,
  submissionId: string,
  sessionContext: EvidenceSessionContext
): Promise<ConnectionMetadataContextsResult> {
  const response = await getJson<ConnectionMetadataContextsResult>(
    `/api/matches/${matchId}/submissions/${submissionId}/connection-contexts`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'contexts'
    } as ConnectionMetadataContextsResponse;
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ...extractErrorDetails(response.data, 'You are not allowed to review these metadata contexts.'),
      kind: 'forbidden'
    };
  }

  if (response.status === 404) {
    return {
      ...extractErrorDetails(response.data, 'No connection metadata exists for this submission.'),
      kind: 'not_found'
    };
  }

  throw new Error('Unexpected connection metadata contexts response received from the server.');
}

export async function getConnectionMetadataHistory(
  matchId: string,
  submissionId: string,
  sessionContext: EvidenceSessionContext
): Promise<ConnectionMetadataHistoryResult> {
  const response = await getJson<ConnectionMetadataHistoryResult>(
    `/api/matches/${matchId}/history/${submissionId}/connection-metadata`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'history'
    } as ConnectionMetadataHistoryResponse;
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ...extractErrorDetails(response.data, 'You are not allowed to review this metadata history.'),
      kind: 'forbidden'
    };
  }

  if (response.status === 404) {
    return {
      ...extractErrorDetails(response.data, 'No stored metadata history exists for this submission.'),
      kind: 'not_found'
    };
  }

  throw new Error('Unexpected connection metadata history response received from the server.');
}
