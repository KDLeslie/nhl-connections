/* Purpose: Enforce the registered-user-only gameplay access rule for authenticated routes. */
import { ApiError } from '../../api/error-handler.js';
import { AUTH_ERROR_CODES } from '../../api/auth/errorCodes.js';
import { ROLES } from '../../security/roles.js';

/**
 * Create the role access service.
 */
export function createRoleAccessService() {
  return {
    assertRegisteredUserSession(session) {
      if (!session) {
        throw new ApiError({
          errorCode: AUTH_ERROR_CODES.AUTHENTICATION_REQUIRED,
          message: 'You must log in before accessing gameplay routes.',
          status: 401
        });
      }

      if (session.role !== ROLES.REGISTERED_USER) {
        throw new ApiError({
          errorCode: AUTH_ERROR_CODES.SESSION_ROLE_FORBIDDEN,
          message: 'Only registered_user sessions may access protected gameplay routes.',
          status: 403
        });
      }
    },
    getLoginRole() {
      return ROLES.REGISTERED_USER;
    }
  };
}
