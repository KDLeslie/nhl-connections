/* Purpose: Centralize UC-41 concurrent-matchmaking policy constants and response hints. */

export const MATCHMAKING_POLICY = Object.freeze({
  normalLoadAssignmentTargetPercent: 95,
  normalLoadFailureRateLimitPercent: 1,
  maxConcurrentActiveMatches: 100,
  maxSimultaneousRequests: 100,
  queueExpirySeconds: 300,
  retryWindowSeconds: 300,
  reconnectWindowSeconds: 60,
  capacityEntryUtilizationPercent: 85,
  capacityEntryConsecutiveWindows: 2,
  capacityEntryWindowSeconds: 60,
  capacityExitUtilizationPercent: 70,
  capacityExitConsecutiveWindows: 2,
  capacityExitWindowSeconds: 60,
  throttleRetryAfterSeconds: 30,
  terminalDuplicateReflectionWindowSeconds: 2,
  queueDiscipline: 'fifo',
  sameCycleBoundaryPrecedence: 'assignment_if_selected_before_expiry_evaluation'
});

export const MATCHMAKING_STATUS = Object.freeze({
  CLOSED_NO_RETRY: 'closed_no_retry',
  EXPIRED: 'expired',
  FAILED: 'failed',
  MATCHED: 'matched',
  PENDING: 'pending',
  QUEUED: 'queued',
  THROTTLED: 'throttled'
});

export const MATCHMAKING_AVAILABILITY_MODE = Object.freeze({
  AVAILABLE: 'available',
  CAPACITY_CONTROLLED: 'capacity_controlled',
  UNAVAILABLE: 'unavailable'
});

export const MATCHMAKING_TRIGGER_TYPE = Object.freeze({
  MANUAL_OVERRIDE: 'manual_override',
  NONE: 'none',
  SERVICE_OUTAGE: 'service_outage',
  UTILIZATION_THRESHOLD: 'utilization_threshold'
});

export const MATCHMAKING_FAILURE_REASON = Object.freeze({
  CAPACITY_EXPIRED: 'capacity_expired',
  DISCONNECT_TIMEOUT: 'disconnect_timeout',
  INVALID_SESSION: 'invalid_session',
  MATCHMAKING_TEMPORARILY_UNAVAILABLE: 'matchmaking_temporarily_unavailable',
  RETRY_WINDOW_MISSED: 'retry_window_missed',
  THROTTLED_HIGH_DEMAND: 'high_demand_throttled'
});

export const MATCHMAKING_ELIGIBILITY_STATE = Object.freeze({
  ELIGIBLE_FOR_RETRY: 'eligible_for_retry',
  INELIGIBLE_TERMINAL: 'ineligible_terminal'
});

export const MATCHMAKING_EVENT_TYPE = Object.freeze({
  ASSIGNED: 'matchmaking_assigned',
  DELAY_NOTICE: 'matchmaking_delay_notice',
  EXPIRED: 'matchmaking_expired',
  RETRY_PROMPT: 'matchmaking_retry_prompt',
  RETRY_WINDOW_CLOSED: 'matchmaking_retry_window_closed'
});

export function isActiveMatchmakingStatus(status) {
  return status === MATCHMAKING_STATUS.PENDING || status === MATCHMAKING_STATUS.QUEUED;
}

export function isTerminalMatchmakingStatus(status) {
  return (
    status === MATCHMAKING_STATUS.MATCHED ||
    status === MATCHMAKING_STATUS.EXPIRED ||
    status === MATCHMAKING_STATUS.FAILED ||
    status === MATCHMAKING_STATUS.CLOSED_NO_RETRY
  );
}

export function createPolicyProfilePayload() {
  return {
    capacityPolicy: {
      entryConsecutiveWindows: MATCHMAKING_POLICY.capacityEntryConsecutiveWindows,
      entryUtilizationPercent: MATCHMAKING_POLICY.capacityEntryUtilizationPercent,
      entryWindowSeconds: MATCHMAKING_POLICY.capacityEntryWindowSeconds,
      exitConsecutiveWindows: MATCHMAKING_POLICY.capacityExitConsecutiveWindows,
      exitUtilizationPercent: MATCHMAKING_POLICY.capacityExitUtilizationPercent,
      exitWindowSeconds: MATCHMAKING_POLICY.capacityExitWindowSeconds
    },
    operationalEnvelope: {
      maxConcurrentActiveMatches: MATCHMAKING_POLICY.maxConcurrentActiveMatches,
      maxSimultaneousRequests: MATCHMAKING_POLICY.maxSimultaneousRequests
    },
    precedencePolicy: {
      fairnessAndCorrectnessOverSpeed: true,
      retryOnlyForNonTerminalRequests: true
    },
    queuePolicy: {
      expirySeconds: MATCHMAKING_POLICY.queueExpirySeconds,
      order: MATCHMAKING_POLICY.queueDiscipline,
      sameCycleBoundaryPrecedence: MATCHMAKING_POLICY.sameCycleBoundaryPrecedence
    },
    recoveryPolicy: {
      explicitRetryRequired: true,
      nonRetryClosure: 'closed_no_retry_then_fresh_request_required',
      retryWindowSeconds: MATCHMAKING_POLICY.retryWindowSeconds
    }
  };
}
