/* Purpose: Define UC-06 turn-submission rejection categories and helper builders. */

export const TURN_REASON_CATEGORY = Object.freeze({
  DUPLICATE_SUBMISSION: "duplicate_submission",
  INVALID_CONNECTION: "invalid_connection",
  POWERUP_BLOCKED: "powerup_blocked",
  PLAYER_NOT_FOUND: "player_not_found",
  RULE_VIOLATION: "rule_violation",
});

export const TURN_REASON_CODE = Object.freeze({
  AMBIGUOUS_PLAYER_NAME: "ambiguous_player_name",
  DUPLICATE_PLAYER: "duplicate_player",
  CONNECTION_USAGE_LIMIT_REACHED: "connection_usage_limit_reached",
  DUPLICATE_PLAYER_IN_CHAIN: "duplicate_player_in_chain",
  INVALID_SUBMITTED_PLAYER_TEXT: "invalid_submitted_player_text",
  NO_QUALIFYING_TEAMMATE_OVERLAP: "no_qualifying_teammate_overlap",
  NHL_VALIDATION_TEMPORARILY_UNAVAILABLE:
    "nhl_validation_temporarily_unavailable",
  PLAYER_BLOCKED_BY_OPPONENT: "player_blocked_by_opponent",
  PLAYER_NOT_RECOGNIZED: "player_not_recognized",
  RATE_LIMITED: "rate_limited",
  UNSUPPORTED_LEAGUE: "unsupported_league",
});

export const TURN_NEXT_STEP_CLASS = Object.freeze({
  CHOOSE_DIFFERENT_PLAYER: "choose_different_player",
  CORRECT_INPUT: "correct_input",
  RETRY_NOW: "retry_now",
  WAIT_FOR_RECOVERY: "wait_for_recovery",
});

/**
 * Create one stable validation error payload entry.
 * @param {{
 *   reasonCategory: string,
 *   reasonCode: string,
 *   message: string,
 *   nextStep: string,
 *   nextStepClass: string,
 *   blockedCriterionType?: string,
 *   blockedCriterionValue?: string,
 *   blockedPlayerName?: string,
 *   blockingOpponentDisplayName?: string,
 *   canonicalPlayerId?: string | null,
 *   priorChainEntryId?: string,
 *   priorOrderIndex?: number
 * }} input
 */
export function createTurnValidationError(input) {
  return {
    ...(input.blockedCriterionType
      ? {
          blockedCriterionType: input.blockedCriterionType,
        }
      : {}),
    ...(input.blockedCriterionValue
      ? {
          blockedCriterionValue: input.blockedCriterionValue,
        }
      : {}),
    ...(input.blockedPlayerName
      ? {
          blockedPlayerName: input.blockedPlayerName,
        }
      : {}),
    ...(input.blockingOpponentDisplayName
      ? {
          blockingOpponentDisplayName: input.blockingOpponentDisplayName,
        }
      : {}),
    ...(typeof input.canonicalPlayerId === "string" ||
    input.canonicalPlayerId === null
      ? {
          canonicalPlayerId: input.canonicalPlayerId,
        }
      : {}),
    message: input.message,
    nextStep: input.nextStep,
    nextStepClass: input.nextStepClass,
    ...(input.priorChainEntryId
      ? {
          priorChainEntryId: input.priorChainEntryId,
        }
      : {}),
    ...(Number.isInteger(input.priorOrderIndex)
      ? {
          priorOrderIndex: input.priorOrderIndex,
        }
      : {}),
    reasonCategory: input.reasonCategory,
    reasonCode: input.reasonCode,
  };
}

/**
 * Build the shared rejected response envelope.
 * @param {{
 *   errors: Array<Record<string, unknown>>,
 *   submissionId: string,
 *   status?: number,
 *   validationStatus?: string
 * }} input
 */
export function createRejectedTurnResponse({
  errors,
  status = 409,
  submissionId,
  validationStatus = "rejected",
}) {
  return {
    body: {
      errors,
      stateChanged: false,
      submissionId,
      timerBehavior: "running_unchanged",
      turnAdvanced: false,
      validationStatus,
    },
    status,
  };
}

/**
 * Build the shared unavailable response envelope.
 * @param {{ retryContext: Record<string, unknown>, submissionId: string }} input
 */
export function createUnavailableTurnResponse({ retryContext, submissionId }) {
  return {
    body: {
      retryContext,
      stateChanged: false,
      submissionId,
      timerBehavior: "running_unchanged",
      turnAdvanced: false,
      validationStatus: "validation_unavailable",
    },
    status: 503,
  };
}

/**
 * Build the shared rate-limited response envelope.
 * @param {{
 *   rateLimit: {
 *     cooldownSeconds: number,
 *     currentCount: number,
 *     limit: number,
 *     retryAfterSeconds: number,
 *     scope: string,
 *     windowSeconds: number
 *   },
 *   submissionId: string
 * }} input
 */
export function createRateLimitedTurnResponse({ rateLimit, submissionId }) {
  return {
    body: {
      rateLimit,
      retryAfterSeconds: rateLimit.retryAfterSeconds,
      stateChanged: false,
      submissionId,
      timerBehavior: "running_unchanged",
      turnAdvanced: false,
      validationStatus: "rate_limited",
    },
    status: 429,
  };
}
