/* Purpose: Define UC-15 frontend types for live powerup feedback events, history, reconnect summaries, and fallback recovery. */

export type MatchPowerupFeedbackOutcomeType =
  | 'full_effect'
  | 'partial_effect'
  | 'fallback_recovered';

export type MatchPowerupFeedbackRecipientMode =
  | 'initiating_player'
  | 'directly_affected_participant'
  | 'state_only_participant';

export type MatchPowerupFeedbackDeliveryMode = 'explicit_message' | 'state_only';

export interface MatchPowerupPartialEffectPayload {
  appliedEffects: string[];
  constraintReason: string;
  unappliedEffects: string[];
}

export interface MatchPowerupAffectedViewPayload {
  availableActionsChanged: boolean;
  chainStateChanged: boolean;
  historyChanged: boolean;
  timerStateChanged: boolean;
  turnStateChanged: boolean;
}

export interface MatchPowerupFeedbackEventPayload {
  activationRequestId: string;
  affectedView: MatchPowerupAffectedViewPayload;
  authoritativeStateVersion: number;
  deliveryMode: MatchPowerupFeedbackDeliveryMode;
  effectSummary: string | null;
  feedbackOutcomeId: string;
  headlineMessage: string | null;
  historyEntryId: string;
  initiatingParticipantDisplayName?: string;
  initiatingParticipantId: string;
  matchId: string;
  outcomeType: MatchPowerupFeedbackOutcomeType;
  partialEffect?: MatchPowerupPartialEffectPayload;
  powerupId: string;
  publishedAt: string;
  recipientMode: MatchPowerupFeedbackRecipientMode;
  recipientParticipantId: string;
}

export interface MatchPowerupFeedbackRealtimeEvent {
  eventType: 'powerup_feedback';
  payload: MatchPowerupFeedbackEventPayload;
}

export interface MatchPowerupFeedbackHistoryEntry {
  feedbackOutcomeId: string;
  historyEntryId: string;
  historySummary: string;
  initiatingParticipantDisplayName?: string;
  initiatingParticipantId: string;
  matchId: string;
  outcomeType: MatchPowerupFeedbackOutcomeType;
  powerupId: string;
  recordedAt: string;
}

export interface MatchPowerupFeedbackHistoryResponse {
  entries: MatchPowerupFeedbackHistoryEntry[];
  matchId: string;
}

export interface MatchPowerupReconnectSummaryItem {
  authoritativeStateVersion: number;
  feedbackOutcomeId: string;
  historyEntryId: string;
  outcomeType: MatchPowerupFeedbackOutcomeType;
  participantId: string;
  powerupId: string;
  publishedAt: string;
  reconnectSummaryId: string;
  summaryMessage: string;
}

export interface MatchPowerupReconnectSummaryResponse {
  matchId: string;
  participantId: string;
  resyncStatus: 'complete';
  stateSnapshot: Record<string, unknown>;
  summaries: MatchPowerupReconnectSummaryItem[];
}

export type MatchPowerupFeedbackFailureReason = 'malformed_payload' | 'incomplete_payload';

export interface MatchPowerupFeedbackRecoveryResponse {
  authoritativeStateVersion: number;
  fallbackNoticeText: string;
  feedbackOutcomeId: string;
  outcomeType: MatchPowerupFeedbackOutcomeType;
  refreshStatus: 'pending' | 'requested' | 'reconciled';
  stalePresentationCleared: boolean;
  stateSnapshot: Record<string, unknown>;
  summaryMessage: string;
}

export interface MatchPowerupFeedbackServiceError {
  errorCode?: string;
  kind: 'error';
  message: string;
  status: number;
}

export interface MatchPowerupFeedbackHistorySuccess {
  data: MatchPowerupFeedbackHistoryResponse;
  kind: 'history_loaded';
  status: 200;
}

export interface MatchPowerupReconnectSummarySuccess {
  data: MatchPowerupReconnectSummaryResponse;
  kind: 'reconnect_loaded';
  status: 200;
}

export interface MatchPowerupFeedbackRecoverySuccess {
  data: MatchPowerupFeedbackRecoveryResponse;
  kind: 'recovery_loaded';
  status: 200;
}

export type MatchPowerupFeedbackHistoryResult =
  | MatchPowerupFeedbackHistorySuccess
  | MatchPowerupFeedbackServiceError;

export type MatchPowerupReconnectSummaryResult =
  | MatchPowerupReconnectSummarySuccess
  | MatchPowerupFeedbackServiceError;

export type MatchPowerupFeedbackRecoveryResult =
  | MatchPowerupFeedbackRecoverySuccess
  | MatchPowerupFeedbackServiceError;
