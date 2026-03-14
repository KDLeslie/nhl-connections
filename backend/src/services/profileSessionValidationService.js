/* Purpose: Validate registered and guest profile access before any profile snapshot or history retrieval. */
import { ApiError } from '../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../models/guest/guestSessionModel.js';
import { ROLES } from '../security/roles.js';
import { PROFILE_ERROR_CODES } from './profileErrorStateService.js';

/**
 * Create the profile session validation service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>
 * }} options
 */
export function createProfileSessionValidationService({
  authenticatedSessionModel,
  guestSessionModel
}) {
  function buildDeniedError(message, recoveryAction) {
    return new ApiError({
      details: {
        recoveryAction
      },
      errorCode: PROFILE_ERROR_CODES.PROFILE_ACCESS_DENIED_SESSION_INVALID,
      message,
      status: 401
    });
  }

  function validateRegisteredSession(request) {
    const sessionId = request.headers['x-session-id'];
    const session = authenticatedSessionModel.findById(sessionId);

    if (!session || session.status !== 'active' || session.role !== ROLES.REGISTERED_USER) {
      throw buildDeniedError(
        'Your registered session is invalid or expired. Please log in again to view your profile.',
        'relogin'
      );
    }

    return {
      accountId: session.accountId,
      playerType: ROLES.REGISTERED_USER,
      sessionId: session.sessionId
    };
  }

  function validateGuestSession(request) {
    const guestSessionId = request.headers['x-guest-session-id'];
    const playerRole = request.headers['x-player-role'];
    const session =
      typeof guestSessionId === 'string' && guestSessionId
        ? guestSessionModel.findById(guestSessionId)
        : null;

    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status === GUEST_SESSION_STATUS.TERMINATED
    ) {
      throw buildDeniedError(
        'Your guest session is invalid or expired. Start a new guest session to view your profile.',
        'start_new_guest_session'
      );
    }

    return {
      guestSessionId: session.guestSessionId,
      playerType: ROLES.GUEST_USER
    };
  }

  function hasGuestCredentials(request) {
    return (
      typeof request.headers['x-player-role'] === 'string' ||
      typeof request.headers['x-guest-session-id'] === 'string'
    );
  }

  return {
    validateHistoryRequest(request) {
      if (typeof request.headers['x-session-id'] === 'string' && request.headers['x-session-id']) {
        return validateRegisteredSession(request);
      }

      if (hasGuestCredentials(request)) {
        return validateGuestSession(request);
      }

      throw buildDeniedError(
        'Your registered session is invalid or expired. Please log in again to view your profile.',
        'relogin'
      );
    },
    validateSummaryRequest(request) {
      if (typeof request.headers['x-session-id'] === 'string' && request.headers['x-session-id']) {
        return validateRegisteredSession(request);
      }

      if (hasGuestCredentials(request)) {
        return validateGuestSession(request);
      }

      throw buildDeniedError(
        'Your registered session is invalid or expired. Please log in again to view your profile.',
        'relogin'
      );
    }
  };
}
