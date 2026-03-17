/* Purpose: Validate request context and session scope for UC-25 competitive-rating routes. */
import { ApiError } from '../../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

export const COMPETITIVE_RATING_CONTEXTS = Object.freeze([
  'competitive_profile',
  'ranked_queue',
  'ranked_match'
]);

/**
 * Create request policy helpers for competitive-rating routes.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>
 * }} options
 */
export function createCompetitiveRatingRequestPolicy({
  authenticatedSessionModel,
  guestSessionModel
}) {
  function buildInvalidSessionError(message = 'A valid session is required to access competitive rating.') {
    return new ApiError({
      errorCode: 'COMPETITIVE_RATING_SESSION_INVALID',
      message,
      status: 401
    });
  }

  function buildAccountRequiredError(
    message = 'Create an account to access persistent competitive rating data.'
  ) {
    return new ApiError({
      errorCode: 'COMPETITIVE_RATING_ACCOUNT_REQUIRED',
      message,
      status: 403
    });
  }

  function hasGuestHeaders(request) {
    return (
      typeof request.headers['x-player-role'] === 'string' ||
      typeof request.headers['x-guest-session-id'] === 'string'
    );
  }

  function resolveGuestSession(request) {
    const guestSessionId = request.headers['x-guest-session-id'];
    const playerRole = request.headers['x-player-role'];
    let session = null;

    if (typeof guestSessionId === 'string' && guestSessionId) {
      session = guestSessionModel.findById(guestSessionId);
    }

    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status === GUEST_SESSION_STATUS.TERMINATED
    ) {
      throw buildInvalidSessionError(
        'Your guest session is invalid or expired. Start a new guest session to continue.'
      );
    }

    return {
      guestSessionId: session.guestSessionId,
      playerType: ROLES.GUEST_USER
    };
  }

  function resolveRegisteredSession(request) {
    const sessionId = request.headers['x-session-id'];
    const session = authenticatedSessionModel.findById(sessionId);

    if (!session || session.status !== 'active') {
      throw buildInvalidSessionError(
        'Your registered session is invalid or expired. Please log in again.'
      );
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw buildAccountRequiredError();
    }

    return {
      accountId: session.accountId,
      playerType: ROLES.REGISTERED_USER,
      sessionId: session.sessionId
    };
  }

  return {
    assertRequestedContext(requestedContext) {
      if (!COMPETITIVE_RATING_CONTEXTS.includes(requestedContext)) {
        throw new ApiError({
          errorCode: 'COMPETITIVE_RATING_INVALID_CONTEXT',
          message:
            'requestedContext must be one of competitive_profile, ranked_queue, or ranked_match.',
          status: 400
        });
      }

      return requestedContext;
    },
    resolveAnySession(request) {
      if (typeof request.headers['x-session-id'] === 'string' && request.headers['x-session-id']) {
        return resolveRegisteredSession(request);
      }

      if (hasGuestHeaders(request)) {
        return resolveGuestSession(request);
      }

      throw buildInvalidSessionError();
    },
    resolveRegisteredSession(request) {
      const session = this.resolveAnySession(request);

      if (session.playerType !== ROLES.REGISTERED_USER) {
        throw buildAccountRequiredError();
      }

      return session;
    }
  };
}
