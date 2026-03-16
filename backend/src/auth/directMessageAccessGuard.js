/* Purpose: Resolve authenticated sessions for UC-24 direct-message and moderation routes. */
import { ROLES } from '../security/roles.js';
import { createDirectMessageError } from '../api/directMessages/directMessageErrorPresenter.js';

function readSessionId(request) {
  const rawValue = request.headers['x-session-id'];
  return typeof rawValue === 'string' && rawValue.trim().length > 0 ? rawValue.trim() : '';
}

/**
 * Create the direct-message access guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>
 * }} options
 */
export function createDirectMessageAccessGuard({
  authenticatedSessionModel
}) {
  function resolveActiveSession(request) {
    const sessionId = readSessionId(request);
    if (!sessionId) {
      throw createDirectMessageError('DIRECT_MESSAGE_UNAUTHENTICATED');
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw createDirectMessageError('DIRECT_MESSAGE_UNAUTHENTICATED');
    }

    return session;
  }

  return {
    requireAdminUser() {
      return (request, _response, next) => {
        try {
          const session = resolveActiveSession(request);
          if (session.role !== ROLES.ADMIN) {
            throw createDirectMessageError('DIRECT_MESSAGE_MODERATION_FORBIDDEN');
          }

          request.directMessageAccess = {
            session
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    },
    requireRegisteredUser() {
      return (request, _response, next) => {
        try {
          const session = resolveActiveSession(request);
          if (session.role !== ROLES.REGISTERED_USER) {
            throw createDirectMessageError('DIRECT_MESSAGE_FORBIDDEN');
          }

          request.directMessageAccess = {
            session
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}

