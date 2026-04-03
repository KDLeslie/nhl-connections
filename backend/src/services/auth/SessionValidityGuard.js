/* Purpose: Enforce server-authoritative session validity on protected gameplay routes. */
import { ApiError } from '../../api/error-handler.js';
import { AUTH_ERROR_CODES } from '../../api/auth/errorCodes.js';

/**
 * Create the session validity guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   roleAccessService: ReturnType<typeof import('./RoleAccessService.js').createRoleAccessService>,
 *   sessionPresenceService?: ReturnType<import('./sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createSessionValidityGuard({
  authenticatedSessionModel,
  roleAccessService,
  sessionPresenceService = null
}) {
  return {
    getRequestSessionId(request) {
      const headerValue = request.headers['x-session-id'];
      return typeof headerValue === 'string' ? headerValue : '';
    },
    requireRegisteredGameplaySession() {
      return (request, response, next) => {
        try {
          const sessionId = this.getRequestSessionId(request);
          const session = sessionId ? authenticatedSessionModel.findById(sessionId) : null;

          if (!session) {
            roleAccessService.assertRegisteredUserSession(null);
          }

          if (session.status !== 'active') {
            throw new ApiError({
              errorCode:
                session.status === 'revoked'
                  ? AUTH_ERROR_CODES.SESSION_REVOKED
                  : session.supersededBySessionId
                    ? AUTH_ERROR_CODES.SESSION_SUPERSEDED
                    : AUTH_ERROR_CODES.SESSION_TERMINATED,
              message: 'The authenticated session is no longer valid for gameplay access.',
              status: 401
            });
          }

          roleAccessService.assertRegisteredUserSession(session);
          request.authenticatedSession = sessionPresenceService?.touchSession(session) ?? session;
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
