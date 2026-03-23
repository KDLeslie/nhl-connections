/* Purpose: Model user-facing UC-07 validation feedback payloads for full and compact display modes. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

const ALLOWED_DISPLAY_MODES = new Set(['full_screen', 'compact']);
const ALLOWED_FEEDBACK_TYPES = new Set(['validating', 'rejected', 'rate_limited', 'warning']);

/**
 * Create one immutable validation-feedback model.
 * @param {{
 *   attemptId: string,
 *   createdAt: string,
 *   displayMode: 'full_screen' | 'compact',
 *   feedbackId: string,
 *   message: string,
 *   type: 'validating' | 'rejected' | 'rate_limited' | 'warning'
 * }} input
 */
export function createValidationFeedback(input) {
  assertNonEmptyString(input.attemptId, 'attemptId');
  assertNonEmptyString(input.createdAt, 'createdAt');
  assertNonEmptyString(input.feedbackId, 'feedbackId');
  assertNonEmptyString(input.message, 'message');

  if (!ALLOWED_DISPLAY_MODES.has(input.displayMode)) {
    throw new TypeError('displayMode must be either full_screen or compact.');
  }
  if (!ALLOWED_FEEDBACK_TYPES.has(input.type)) {
    throw new TypeError('type must be validating, rejected, rate_limited, or warning.');
  }

  return Object.freeze({
    attemptId: input.attemptId.trim(),
    createdAt: input.createdAt.trim(),
    displayMode: input.displayMode,
    feedbackId: input.feedbackId.trim(),
    message: input.message.trim(),
    type: input.type
  });
}
