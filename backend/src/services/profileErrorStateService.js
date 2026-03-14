/* Purpose: Build consistent profile error and partial-state payloads for the UC-04 API contract. */

export const PROFILE_ERROR_CODES = Object.freeze({
  PROFILE_ACCESS_DENIED_SESSION_INVALID: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
  PROFILE_HISTORY_REGISTERED_ONLY: 'PROFILE_HISTORY_REGISTERED_ONLY',
  PROFILE_UNAVAILABLE: 'PROFILE_UNAVAILABLE'
});

/**
 * Create the profile error-state service.
 */
export function createProfileErrorStateService() {
  return {
    buildHistoryForbiddenResponse() {
      return {
        errorCode: PROFILE_ERROR_CODES.PROFILE_HISTORY_REGISTERED_ONLY,
        message: 'Only registered players can view full profile history.'
      };
    },
    buildPartialResponse({ availableData, message, missingFields, snapshotCapturedAt }) {
      return {
        availableData,
        message,
        missingFields,
        playerType: 'registered_user',
        snapshotCapturedAt
      };
    },
    buildSessionDeniedResponse({ message, recoveryAction }) {
      return {
        errorCode: PROFILE_ERROR_CODES.PROFILE_ACCESS_DENIED_SESSION_INVALID,
        message,
        recoveryAction
      };
    },
    buildUnavailableResponse(message = 'Profile data is temporarily unavailable.') {
      return {
        errorCode: PROFILE_ERROR_CODES.PROFILE_UNAVAILABLE,
        message,
        retryHint: 'refresh_or_revisit_profile',
        retryable: true
      };
    }
  };
}
