/* Purpose: Authorize guest and registered sessions for single-player practice routes. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';
import { buildPracticeSessionKey } from '../../practice/types.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create the UC-30 practice access guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createRequirePracticeAccess({
  authenticatedSessionModel,
  guestSessionModel,
  sessionPresenceService = null
}) {
  function resolveRegisteredActor(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active' || session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'practice_session_invalid',
        message: 'A valid registered practice session is required.',
        status: 401
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      accountId: refreshedSession.accountId ?? session.accountId,
      role: ROLES.REGISTERED_USER,
      sessionId: refreshedSession.sessionId ?? sessionId
    };
  }

  function resolveGuestActor(request) {
    const role = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    if (role !== ROLES.GUEST_USER && !guestSessionId) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      role !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw new ApiError({
        errorCode: 'practice_session_invalid',
        message: 'A valid guest practice session is required.',
        status: 401
      });
    }

    return {
      guestSessionId,
      role: ROLES.GUEST_USER
    };
  }

  function resolveActor(request) {
    return resolveRegisteredActor(request) ?? resolveGuestActor(request) ?? (() => {
      throw new ApiError({
        errorCode: 'practice_session_invalid',
        message: 'A valid practice session is required.',
        status: 401
      });
    })();
  }

  return {
    requireSession() {
      return (request, _response, next) => {
        try {
          const practiceActor = resolveActor(request);
          request.practiceActor = {
            ...practiceActor,
            sessionKey: buildPracticeSessionKey(practiceActor)
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
