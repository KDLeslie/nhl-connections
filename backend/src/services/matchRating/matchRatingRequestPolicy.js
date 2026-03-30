/* Purpose: Enforce UC-26 caller roles and match rating outcome access boundaries. */
import { ApiError } from '../../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

/**
 * Create match rating request policy helpers.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>
 * }} options
 */
export function createMatchRatingRequestPolicy({
  authenticatedSessionModel,
  guestSessionModel
}) {
  function buildForbiddenError(message) {
    return new ApiError({
      errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
      message,
      status: 403
    });
  }

  function buildInvalidSessionError(message) {
    return new ApiError({
      errorCode: 'MATCH_RATING_OUTCOME_SESSION_INVALID',
      message,
      status: 401
    });
  }

  function resolveRegisteredSession(request) {
    const sessionId = request.headers['x-session-id'];
    const session = authenticatedSessionModel.findById(sessionId);

    if (!session || session.status !== 'active') {
      throw buildInvalidSessionError('Your registered session is invalid or expired.');
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw buildForbiddenError('Only registered participants can access match rating outcomes.');
    }

    return {
      accountId: session.accountId,
      playerType: ROLES.REGISTERED_USER,
      sessionId: session.sessionId
    };
  }

  function resolveGuestSession(request) {
    const guestSessionId = request.headers['x-guest-session-id'];
    const playerRole = request.headers['x-player-role'];

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw buildInvalidSessionError('Guest session is invalid or expired.');
    }

    return {
      guestSessionId: session.guestSessionId,
      playerType: ROLES.GUEST_USER
    };
  }

  return {
    assertSystemCaller(request) {
      const role = request.headers['x-player-role'];
      if (role !== ROLES.BACKEND_SERVICE) {
        throw buildForbiddenError('Only system callers may process match rating outcomes.');
      }

      return {
        playerType: ROLES.BACKEND_SERVICE
      };
    },
    resolveParticipantSession(request) {
      if (typeof request.headers['x-session-id'] === 'string' && request.headers['x-session-id']) {
        return resolveRegisteredSession(request);
      }

      if (
        typeof request.headers['x-player-role'] === 'string' ||
        typeof request.headers['x-guest-session-id'] === 'string'
      ) {
        return resolveGuestSession(request);
      }

      throw buildInvalidSessionError('A valid session is required to access match rating outcomes.');
    },
    resolveRegisteredParticipant(request) {
      const session = this.resolveParticipantSession(request);
      if (session.playerType !== ROLES.REGISTERED_USER) {
        throw buildForbiddenError('Guest sessions cannot access match rating outcomes.');
      }
      return session;
    }
  };
}
