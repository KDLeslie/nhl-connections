/* Purpose: Normalize UC-15 partial-effect details so applied and unapplied outcomes stay explicit and testable. */

/**
 * Create one partial-effect detail record.
 * @param {{
 *   appliedEffects: string[],
 *   constraintReason: string,
 *   feedbackOutcomeId: string,
 *   unappliedEffects: string[]
 * }} input
 */
export function createPartialEffectDetail(input) {
  if (!Array.isArray(input.appliedEffects) || input.appliedEffects.length === 0) {
    throw new TypeError('appliedEffects must contain at least one value.');
  }

  if (!Array.isArray(input.unappliedEffects) || input.unappliedEffects.length === 0) {
    throw new TypeError('unappliedEffects must contain at least one value.');
  }

  return {
    appliedEffects: [...input.appliedEffects],
    constraintReason: input.constraintReason,
    displayVariant: 'partial_effect',
    feedbackOutcomeId: input.feedbackOutcomeId,
    unappliedEffects: [...input.unappliedEffects]
  };
}
