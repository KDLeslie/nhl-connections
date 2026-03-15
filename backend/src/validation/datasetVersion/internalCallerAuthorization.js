/* Purpose: Enforce UC-38 backend-service-only access to internal active-dataset inspection routes. */

import { ApiError } from '../../api/error-handler.js';
import { ROLES } from '../../security/roles.js';

/**
 * Assert that the request caller is the backend service role.
 * @param {import('express').Request} request
 */
export function assertInternalDatasetCaller(request) {
  if (request.headers['x-player-role'] !== ROLES.BACKEND_SERVICE) {
    throw new ApiError({
      errorCode: 'active_validation_dataset_forbidden',
      message: 'Only backend_service callers may inspect active validation datasets.',
      status: 403
    });
  }
}

