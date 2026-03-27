/* Purpose: Build normalized UC-43 validation outcome payloads for accepted and rejected actions. */

/**
 * Create the validation outcome response builder.
 */
export function createValidationOutcomeSchema() {
  return {
    accepted({ actionId, stateVersion }) {
      return {
        actionId,
        authoritativeStateBroadcasted: true,
        stateVersion,
        validationStatus: 'accepted'
      };
    },
    rejected({
      actionId,
      nextActionGuidance,
      reasonCode,
      validationStatus
    }) {
      return {
        actionId,
        clientFeedbackRequired: true,
        nextActionGuidance,
        partialStateApplied: false,
        reasonCode,
        stateChanged: false,
        validationStatus
      };
    },
    unavailable({ actionId = null }) {
      return {
        actionId,
        clientFeedbackRequired: true,
        nextActionGuidance: 'retry_after_recovery',
        partialStateApplied: false,
        reasonCode: 'service_temporarily_unavailable',
        stateChanged: false,
        validationStatus: 'rejected_unavailable'
      };
    }
  };
}

