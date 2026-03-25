/* Purpose: Normalize ranked-vs-restricted visibility policy decisions for UC-027 participant-rating responses. */
import { randomUUID } from 'node:crypto';

export const MATCH_PARTICIPANT_ALLOWED_DISPLAYS = Object.freeze(['exact_rating', 'rating_hidden']);

function assertEnum(value, fieldName, allowedValues) {
  if (!allowedValues.includes(value)) {
    throw new TypeError(`${fieldName} must be one of ${allowedValues.join(', ')}.`);
  }
}

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Build one visibility-policy evaluation result.
 * @param {{
 *   allowedDisplay: 'exact_rating' | 'rating_hidden',
 *   evaluatedAt: string,
 *   matchMode: 'ranked' | 'non_ranked',
 *   policyEvaluationId?: string,
 *   privacyRestricted: boolean,
 *   requestId: string
 * }} input
 */
export function createMatchRatingVisibilityPolicyEvaluation(input) {
  assertEnum(input.allowedDisplay, 'allowedDisplay', MATCH_PARTICIPANT_ALLOWED_DISPLAYS);
  assertEnum(input.matchMode, 'matchMode', ['ranked', 'non_ranked']);
  assertNonEmptyString(input.evaluatedAt, 'evaluatedAt');
  assertNonEmptyString(input.requestId, 'requestId');

  if (
    input.allowedDisplay === 'exact_rating' &&
    (input.matchMode !== 'ranked' || Boolean(input.privacyRestricted))
  ) {
    throw new TypeError('exact_rating visibility is allowed only for non-restricted ranked matches.');
  }

  if (
    input.allowedDisplay === 'rating_hidden' &&
    input.matchMode === 'ranked' &&
    !input.privacyRestricted
  ) {
    throw new TypeError('rating_hidden visibility requires non-ranked mode or a privacy restriction.');
  }

  return {
    allowedDisplay: input.allowedDisplay,
    evaluatedAt: input.evaluatedAt,
    matchMode: input.matchMode,
    policyEvaluationId: input.policyEvaluationId ?? randomUUID(),
    privacyRestricted: Boolean(input.privacyRestricted),
    requestId: input.requestId.trim()
  };
}
