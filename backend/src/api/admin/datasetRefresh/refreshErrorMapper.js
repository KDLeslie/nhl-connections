/* Purpose: Normalize UC-38 request-validation and domain failures into stable API errors. */

import { ApiError } from '../../error-handler.js';

function buildFieldError(field, reason, message) {
  return {
    field,
    message,
    reason
  };
}

/**
 * Create the dataset-refresh error mapper.
 */
export function createRefreshErrorMapper() {
  return {
    toApiError(error) {
      if (error instanceof ApiError) {
        return error;
      }

      return new ApiError({
        errorCode: 'dataset_refresh_internal_error',
        message:
          error instanceof Error
            ? error.message
            : 'The dataset refresh request could not be completed.',
        status: 500
      });
    },
    validationError(fieldErrors, message) {
      return new ApiError({
        errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
        fieldErrors,
        message,
        status: 400
      });
    },
    buildFieldError
  };
}

