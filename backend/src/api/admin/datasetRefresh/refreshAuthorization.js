/* Purpose: Enforce UC-38 admin and backend-service authorization for privileged refresh operations. */

import { ApiError } from '../../error-handler.js';
import { ROLES } from '../../../security/roles.js';

/**
 * Assert that the request caller may start or inspect privileged dataset refreshes.
 * @param {import('express').Request} request
 */
export function assertRefreshPrivilegedCaller(request) {
  const role = request.headers['x-player-role'];
  if (role !== ROLES.ADMIN && role !== ROLES.BACKEND_SERVICE) {
    throw new ApiError({
      errorCode: 'dataset_refresh_forbidden',
      message: 'Only admin or backend_service callers may manage dataset refresh runs.',
      status: 403
    });
  }
}

