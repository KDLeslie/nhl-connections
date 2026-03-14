/* Purpose: Apply duplicate identity checks that require current account-store state. */
import { ApiError } from '../api/error-handler.js';

/**
 * Build a duplicate-aware validation error.
 * @param {Array<{ field: string, reason: string, message: string }>} fieldErrors
 */
function createDuplicateError(fieldErrors) {
  return new ApiError({
    status: 409,
    errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
    fieldErrors,
    message: 'The registration details are already in use.'
  });
}

/**
 * Create the duplicate identity validation service.
 * @param {{ playerAccountModel: ReturnType<import('../models/player-account.js').createPlayerAccountModel> }} options
 */
export function createRegistrationValidationService({ playerAccountModel }) {
  return {
    /**
     * Ensure the requested username and canonical email are still available.
     * @param {{ username: string, emailCanonical: string }} input
     */
    assertIdentityAvailable(input) {
      const existing = playerAccountModel.findByIdentity(input);
      const fieldErrors = [];

      if (existing.byUsername) {
        fieldErrors.push({
          field: 'username',
          message: 'Username is already in use.',
          reason: 'duplicate_username'
        });
      }

      if (existing.byEmail) {
        fieldErrors.push({
          field: 'email',
          message: 'Email is already in use.',
          reason: 'duplicate_email'
        });
      }

      if (fieldErrors.length > 0) {
        throw createDuplicateError(fieldErrors);
      }
    }
  };
}
