/* Purpose: Enforce the guest-user RBAC boundary for guest-session retry and termination routes. */
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';

/**
 * Create guest-session authorization middleware.
 */
export function createGuestAuthzGuard() {
  return {
    allowAnonymousCreate() {
      return (request, _response, next) => {
        const currentRole = request.headers['x-player-role'];
        if (!currentRole || currentRole === ROLES.GUEST_USER) {
          next();
          return;
        }

        next(
          new ApiError({
            errorCode: 'GUEST_SESSION_FORBIDDEN',
            message: 'Only guest players can use the guest session flow.',
            status: 403
          })
        );
      };
    },
    requireGuestSession() {
      return (request, _response, next) => {
        const currentRole = request.headers['x-player-role'];
        const credentialSessionId = request.headers['x-guest-session-id'];

        if (currentRole !== ROLES.GUEST_USER) {
          next(
            new ApiError({
              errorCode: 'GUEST_SESSION_FORBIDDEN',
              message: 'Only guest players can use the guest session flow.',
              status: 403
            })
          );
          return;
        }

        if (
          typeof credentialSessionId === 'string' &&
          credentialSessionId !== request.params.guestSessionId
        ) {
          next(
            new ApiError({
              errorCode: 'GUEST_SESSION_FORBIDDEN',
              message: 'The supplied guest session credential does not match the requested session.',
              status: 403
            })
          );
          return;
        }

        next();
      };
    }
  };
}
