/* Purpose: Define shared UC-13/UC-14 frontend types for in-match powerup list, activation, realtime, and resync flows. */

export type MatchPowerupAvailabilityState =
  | 'match_state_blocked'
  | 'no_uses_remaining'
  | 'timing_blocked'
  | 'usable';

export type MatchPowerupTimingWindowType = 'custom_powerup_window' | 'default_active_turn';

export type MatchPowerupActivationOutcome =
  | 'consumed'
  | 'rejected_apply_validation'
  | 'rejected_conflict'
  | 'rejected_match_state'
  | 'rejected_no_uses'
  | 'rejected_target'
  | 'rejected_timing'
  | 'rolled_back_after_failure';

export interface MatchPowerupOption {
  availabilityState: MatchPowerupAvailabilityState;
  displayName: string;
  lastOutcome?: MatchPowerupActivationOutcome | 'none';
  lastUpdatedAt?: string;
  powerupId: string;
  remainingUses: number;
  requiresGraphValidation: boolean;
  requiresTarget: boolean;
  timingWindowType: MatchPowerupTimingWindowType;
}

export interface MatchPowerupBlockTargetCatalog {
  teamOptions: string[];
  yearOptions: string[];
}

export interface MatchPowerupListResponse {
  blockTargetCatalog?: MatchPowerupBlockTargetCatalog;
  currentTurnOwnerParticipantId: string;
  listTeamsResult?: MatchPowerupListTeamsResult;
  matchId: string;
  matchStateAllowsPowerups: boolean;
  participantId: string;
  powerups: MatchPowerupOption[];
  turnTimerRemainingMs: number;
}

export interface MatchPowerupInventoryItem {
  lastOutcome: MatchPowerupActivationOutcome | 'none';
  lastUpdatedAt: string;
  powerupId: string;
  remainingUses: number;
}

export interface MatchPowerupInventoryResponse {
  matchId: string;
  participantId: string;
  powerups: MatchPowerupInventoryItem[];
}

export interface MatchPowerupActivationResponse {
  activationRequestId: string;
  listTeamsResult?: MatchPowerupListTeamsResult;
  matchId?: string;
  matchLogEntryId?: string;
  message: string;
  outcome: MatchPowerupActivationOutcome;
  participantId?: string;
  powerupId?: string;
  reason?: 'first_valid_server_received';
  recoveryAction?: 'rollback_effect';
  remainingUsesAfter?: number;
  remainingUsesCurrent?: number;
  stateVersion?: number;
  targetRequired?: boolean;
  timingWindowType?: MatchPowerupTimingWindowType;
}

export interface MatchPowerupListTeamsEntry {
  seasonLabel: string;
  teamDisplayName: string | null;
  teamId: string;
}

export interface MatchPowerupListTeamsResult {
  currentPlayerDisplayName: string;
  currentPlayerId: string;
  generatedAt: string;
  teams: MatchPowerupListTeamsEntry[];
}

export interface MatchPowerupResyncResponse {
  includesMissedEventReplay: false;
  matchId: string;
  participantId: string;
  resyncSource: 'latest_authoritative_snapshot';
  state: Record<string, unknown>;
  stateVersion: number;
}

export interface MatchPowerupServiceError {
  errorCode?: string;
  kind: 'error';
  message: string;
  status: number;
}

export interface MatchPowerupListSuccess {
  data: MatchPowerupListResponse;
  kind: 'loaded';
  status: 200;
}

export interface MatchPowerupActivationConsumed {
  data: MatchPowerupActivationResponse & {
    outcome: 'consumed';
  };
  kind: 'consumed';
  status: 200;
}

export interface MatchPowerupActivationRejected {
  data: MatchPowerupActivationResponse;
  kind: 'rejected';
  status: 409 | 422;
}

export interface MatchPowerupResyncSuccess {
  data: MatchPowerupResyncResponse;
  kind: 'resynced';
  status: 200;
}

export type MatchPowerupListResult = MatchPowerupListSuccess | MatchPowerupServiceError;
export type MatchPowerupActivationResult =
  | MatchPowerupActivationConsumed
  | MatchPowerupActivationRejected
  | MatchPowerupServiceError;
export type MatchPowerupResyncResult = MatchPowerupResyncSuccess | MatchPowerupServiceError;

export interface MatchPowerupStateAppliedEvent {
  eventType: 'powerup_state_applied';
  payload: {
    affectedParticipantIds: string[];
    dispatchedAt: string;
    effectSummary: string;
    matchId: string;
    state: Record<string, unknown>;
    stateVersion: number;
    triggeringPowerupId: string;
  };
}

export interface MatchPowerupConsumedEvent {
  eventType: 'powerup_consumed';
  payload: {
    affectedParticipantIds: string[];
    dispatchedAt: string;
    matchId: string;
    matchLogEntryId: string;
    participantId: string;
    powerupId: string;
    remainingUsesAfter: number;
    state: Record<string, unknown>;
    stateVersion: number;
  };
}

export interface MatchPowerupRollbackEvent {
  eventType: 'powerup_consumption_rolled_back';
  payload: {
    affectedParticipantIds: string[];
    dispatchedAt: string;
    matchId: string;
    message: string;
    participantId: string;
    powerupId: string;
    recoveryAction: 'rollback_effect';
    remainingUsesCurrent: number;
    state: Record<string, unknown>;
    stateVersion: number;
  };
}

export interface MatchPowerupActivationRejectedEvent {
  eventType: 'powerup_activation_rejected';
  payload: {
    activationRequestId: string;
    matchId: string;
    message: string;
    outcome: Exclude<MatchPowerupActivationOutcome, 'consumed' | 'rolled_back_after_failure'>;
    recipientParticipantIds: string[];
  };
}

export type MatchPowerupRealtimeEvent =
  | MatchPowerupActivationRejectedEvent
  | MatchPowerupConsumedEvent
  | MatchPowerupRollbackEvent
  | MatchPowerupStateAppliedEvent;
