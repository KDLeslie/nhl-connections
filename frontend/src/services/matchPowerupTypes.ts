/* Purpose: Define shared UC-13 frontend types for in-match powerup list, activation, realtime, and resync flows. */

export type MatchPowerupAvailabilityState =
  | 'match_state_blocked'
  | 'no_uses_remaining'
  | 'timing_blocked'
  | 'usable';

export type MatchPowerupTimingWindowType = 'custom_powerup_window' | 'default_active_turn';

export interface MatchPowerupOption {
  availabilityState: MatchPowerupAvailabilityState;
  displayName: string;
  powerupId: string;
  remainingUses: number;
  requiresGraphValidation: boolean;
  requiresTarget: boolean;
  timingWindowType: MatchPowerupTimingWindowType;
}

export interface MatchPowerupListResponse {
  currentTurnOwnerParticipantId: string;
  matchId: string;
  matchStateAllowsPowerups: boolean;
  participantId: string;
  powerups: MatchPowerupOption[];
  turnTimerRemainingMs: number;
}

export type MatchPowerupActivationOutcome =
  | 'accepted'
  | 'rejected_conflict'
  | 'rejected_match_state'
  | 'rejected_no_uses'
  | 'rejected_target'
  | 'rejected_timing';

export interface MatchPowerupActivationResponse {
  activationRequestId: string;
  message: string;
  outcome: MatchPowerupActivationOutcome;
  powerupId?: string;
  reason?: 'first_valid_server_received';
  targetRequired?: boolean;
  timingWindowType?: MatchPowerupTimingWindowType;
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

export interface MatchPowerupActivationAccepted {
  data: MatchPowerupActivationResponse & {
    outcome: 'accepted';
  };
  kind: 'accepted';
  status: 202;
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
  | MatchPowerupActivationAccepted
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

export interface MatchPowerupActivationRejectedEvent {
  eventType: 'powerup_activation_rejected';
  payload: {
    activationRequestId: string;
    matchId: string;
    message: string;
    outcome: Exclude<MatchPowerupActivationOutcome, 'accepted'>;
    recipientParticipantIds: string[];
  };
}

export type MatchPowerupRealtimeEvent =
  | MatchPowerupActivationRejectedEvent
  | MatchPowerupStateAppliedEvent;
