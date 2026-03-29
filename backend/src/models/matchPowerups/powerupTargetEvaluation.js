/* Purpose: Represent UC-13 target validation outcomes with explicit failure reasons for actionable feedback. */

const VALID_FAILURE_REASONS = new Set([
  'none',
  'target_invalid_for_match_state',
  'target_missing',
  'target_not_required'
]);

/**
 * Create one target-evaluation result.
 * @param {{
 *   activationRequestId: string,
 *   evaluatedAt: string,
 *   failureReason: 'none' | 'target_missing' | 'target_invalid_for_match_state' | 'target_not_required',
 *   targetRequired: boolean,
 *   targetValid: boolean
 * }} input
 */
export function createPowerupTargetEvaluation(input) {
  if (!VALID_FAILURE_REASONS.has(input.failureReason)) {
    throw new TypeError('failureReason must be one of the UC-13 target evaluation reasons.');
  }

  return {
    activationRequestId: input.activationRequestId,
    evaluatedAt: input.evaluatedAt,
    failureReason: input.failureReason,
    targetRequired: input.targetRequired === true,
    targetValid: input.targetValid === true
  };
}
