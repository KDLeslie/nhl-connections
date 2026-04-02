/* Purpose: Compose FR-016 structured guidance for duplicate-check unavailability. */

const GUIDANCE = Object.freeze({
  nextStepCode: 'retry_now',
  nextStepText: 'Retry the submission now.',
  reasonCode: 'duplicate_check_temporarily_unavailable',
  reasonText: 'Duplicate checking is temporarily unavailable.',
  retryMode: 'manual_retry_allowed',
  stateExpectationCode: 'match_progress_unchanged',
  stateExpectationText: 'Match progress remains unchanged.'
});

/**
 * Create the unavailable-guidance composer.
 */
export function createUnavailableGuidanceService() {
  return {
    buildGuidance() {
      return {
        ...GUIDANCE,
        guidanceMessage: `${GUIDANCE.reasonText} ${GUIDANCE.nextStepText} ${GUIDANCE.stateExpectationText}`
      };
    }
  };
}
