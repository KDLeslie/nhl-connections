/* Purpose: Map UC-44 validation failure categories to deterministic player-facing next steps. */

import { TURN_NEXT_STEP_CLASS, TURN_REASON_CATEGORY } from '../../api/errors/turnSubmissionErrors.js';

/**
 * Select one next-step guidance block.
 * @param {{
 *   manualRetryRequired?: boolean,
 *   normalization?: ReturnType<import('./normalization.js').normalizePlayerSubmissionText>,
 *   reasonCategory: string
 * }} input
 */
export function selectGuidance(input) {
  if (input.reasonCategory === TURN_REASON_CATEGORY.PLAYER_NOT_FOUND) {
    const normalizationHint =
      input.normalization?.normalizationApplied === true
        ? ' Spacing and case were already normalized before validation.'
        : '';

    return {
      nextStep: `Check the spelling of the player name and submit again.${normalizationHint}`.trim(),
      nextStepClass: TURN_NEXT_STEP_CLASS.CORRECT_INPUT
    };
  }

  if (input.reasonCategory === TURN_REASON_CATEGORY.RULE_VIOLATION) {
    return {
      nextStep: 'Correct the submitted player name and submit again.',
      nextStepClass: TURN_NEXT_STEP_CLASS.CORRECT_INPUT
    };
  }

  if (input.reasonCategory === 'validation_unavailable') {
    return input.manualRetryRequired
      ? {
          nextStep: 'Validation is still unavailable. Retry now when you are ready.',
          nextStepClass: TURN_NEXT_STEP_CLASS.RETRY_NOW
        }
      : {
          nextStep: 'Validation is temporarily unavailable. Wait for recovery or retry again shortly.',
          nextStepClass: TURN_NEXT_STEP_CLASS.WAIT_FOR_RECOVERY
        };
  }

  return {
    nextStep: 'Choose a different player and submit again.',
    nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER
  };
}
