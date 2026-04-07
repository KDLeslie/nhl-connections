/* Purpose: Enforce active-session role checks for UC-17 lobby routes and attach the resolved session. */
import { AUTH_ERROR_CODES } from '../auth/errorCodes.js';
import { ApiError } from '../error-handler.js';

/**
 * Create the generic role guard for protected API routes.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createRequireRole({
  authenticatedSessionModel,
  sessionPresenceService = null
}) {
  function getSessionId(request) {
    const sessionId = request.headers['x-session-id'];
    return typeof sessionId === 'string' && sessionId.trim().length > 0 ? sessionId.trim() : '';
  }

  return {
    requireRole(requiredRole, options = {}) {
      const unauthorizedMessage =
        options.unauthorizedMessage ?? 'You must log in before managing a private lobby.';
      const forbiddenMessage =
        options.forbiddenMessage ?? `Only ${requiredRole} sessions may manage private lobbies.`;

      return (request, _response, next) => {
        try {
          const sessionId = getSessionId(request);
          if (!sessionId) {
            throw new ApiError({
              errorCode: AUTH_ERROR_CODES.AUTHENTICATION_REQUIRED,
              message: unauthorizedMessage,
              status: 401
            });
          }

          const session = authenticatedSessionModel.findById(sessionId);
          if (!session || session.status !== 'active') {
            throw new ApiError({
              errorCode: AUTH_ERROR_CODES.AUTHENTICATION_REQUIRED,
              message: unauthorizedMessage,
              status: 401
            });
          }

          if (session.role !== requiredRole) {
            throw new ApiError({
              errorCode: AUTH_ERROR_CODES.SESSION_ROLE_FORBIDDEN,
              message: forbiddenMessage,
              status: 403
            });
          }

          request.authenticatedSession = sessionPresenceService?.touchSession(session) ?? session;
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
