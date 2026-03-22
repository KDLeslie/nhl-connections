/* Purpose: Enforce UC-38 admin and backend-service authorization for privileged refresh operations. */

import { ApiError } from '../../error-handler.js';
import { ROLES } from '../../../security/roles.js';

function readHeader(request, name) {
  const value = request.headers[name];
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

/**
 * Assert that the request caller may start or inspect privileged dataset refreshes.
 * @param {import('express').Request} request
 */
export function assertRefreshPrivilegedCaller(request) {
  const role = readHeader(request, 'x-player-role');
  if (role !== ROLES.ADMIN && role !== ROLES.BACKEND_SERVICE) {
    throw new ApiError({
      errorCode: 'dataset_refresh_forbidden',
      message: 'Only admin or backend_service callers may manage dataset refresh runs.',
      status: 403
    });
  }

  if (role === ROLES.BACKEND_SERVICE) {
    const expectedInternalSecret =
      process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET ?? 'change_me';
    const providedInternalSecret = readHeader(request, 'x-internal-caller-secret');
    if (
      typeof providedInternalSecret !== 'string' ||
      providedInternalSecret !== expectedInternalSecret
    ) {
      throw new ApiError({
        errorCode: 'dataset_refresh_forbidden',
        message: 'Only approved backend_service callers may manage dataset refresh runs.',
        status: 403
      });
    }
  }
}
