/* Purpose: Define UC-16 frontend types for live opponent-usage events, reconnect summaries, and non-live review records. */

export type OpponentPowerupUsagePresentationMode = 'rich_notice' | 'text_fallback';

export interface OpponentPowerupUsageAffectedViewPayload {
  availableActionsChanged: boolean;
  chainStateChanged: boolean;
  timerStateChanged: boolean;
  turnStateChanged: boolean;
}

export interface OpponentPowerupUsageEventPayload {
  activationRequestId: string;
  affectedView: OpponentPowerupUsageAffectedViewPayload;
  authoritativeStateVersion: number;
  effectSummary: string;
  headlineText: string;
  initiatingParticipantDisplayName?: string;
  initiatingParticipantId: string;
  matchId: string;
  powerupId: string;
  presentationMode: OpponentPowerupUsagePresentationMode;
  publishedAt: string;
  recipientParticipantId: string;
  sequenceNumber: number;
  usageOutcomeId: string;
}

export interface OpponentPowerupUsageRealtimeEvent {
  eventType: 'opponent_powerup_usage';
  payload: OpponentPowerupUsageEventPayload;
}

export interface OpponentPowerupUsageReviewRecord {
  authoritativeStateVersion: number;
  initiatingParticipantDisplayName?: string;
  initiatingParticipantId: string;
  powerupId: string;
  recordedAt: string;
  reviewRecordId: string;
  reviewSummary: string;
  sequenceNumber: number;
  usageOutcomeId: string;
}

export interface OpponentPowerupUsageReviewRecordsResponse {
  entries: OpponentPowerupUsageReviewRecord[];
  matchId: string;
}

export interface OpponentPowerupReconnectSummaryItem {
  authoritativeStateVersion: number;
  initiatingParticipantDisplayName?: string;
  initiatingParticipantId: string;
  participantId: string;
  powerupId: string;
  publishedAt: string;
  reconnectSummaryId: string;
  sequenceNumber: number;
  summaryMessage: string;
  usageOutcomeId: string;
}

export interface OpponentPowerupReconnectSummaryResponse {
  matchId: string;
  participantId: string;
  resyncStatus: 'complete';
  stateSnapshot: Record<string, unknown>;
  summaries: OpponentPowerupReconnectSummaryItem[];
}

export interface OpponentPowerupUsageServiceError {
  errorCode?: string;
  kind: 'error';
  message: string;
  status: number;
}

export interface OpponentPowerupUsageReviewRecordsSuccess {
  data: OpponentPowerupUsageReviewRecordsResponse;
  kind: 'review_records_loaded';
  status: 200;
}

export interface OpponentPowerupReconnectSummarySuccess {
  data: OpponentPowerupReconnectSummaryResponse;
  kind: 'reconnect_loaded';
  status: 200;
}

export type OpponentPowerupUsageReviewRecordsResult =
  | OpponentPowerupUsageReviewRecordsSuccess
  | OpponentPowerupUsageServiceError;

export type OpponentPowerupReconnectSummaryResult =
  | OpponentPowerupReconnectSummarySuccess
  | OpponentPowerupUsageServiceError;
