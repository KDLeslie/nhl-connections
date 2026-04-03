/* Purpose: Enforce UC-15 participant-scoped feedback access and admin review-path restrictions. */

import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';
import { ApiError } from '../error-handler.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create middleware factory for UC-15 feedback route access.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>,
 *   powerupFeedbackService: ReturnType<import('../../services/matchPowerups/powerupFeedbackService.js').createPowerupFeedbackService>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createRequireMatchFeedbackAccess({
  authenticatedSessionModel,
  guestSessionModel,
  matchPowerupActivationService,
  powerupFeedbackService,
  sessionPresenceService = null
}) {
  function isKnownParticipant(matchId, participantId) {
    return (
      powerupFeedbackService.hasMatchParticipant({ matchId, participantId }) ||
      matchPowerupActivationService.hasMatchParticipant({ matchId, participantId })
    );
  }

  function resolveRegisteredSession(request, { allowAdminReview }) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_FEEDBACK_AUTHENTICATION_REQUIRED',
        message: 'A valid active session is required for powerup feedback routes.',
        status: 401
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    if (session.role === ROLES.ADMIN) {
      if (!allowAdminReview || readHeader(request, 'x-feedback-review-mode') !== 'admin') {
        throw new ApiError({
          errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
          message: 'Admin access requires the approved feedback review path.',
          status: 403
        });
      }

      return {
        accountId: refreshedSession.accountId,
        participantId: null,
        role: ROLES.ADMIN
      };
    }

    if (refreshedSession.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
        message: 'Only registered or guest match participants can access feedback routes.',
        status: 403
      });
    }

    return {
      accountId: refreshedSession.accountId,
      participantId: `account:${refreshedSession.accountId}`,
      role: ROLES.REGISTERED_USER
    };
  }

  function resolveGuestSession(request) {
    const playerRole = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');

    if (!playerRole && !guestSessionId) {
      return null;
    }

    const guestSession = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !guestSession ||
      guestSession.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_FEEDBACK_AUTHENTICATION_REQUIRED',
        message: 'An active guest session is required for powerup feedback routes.',
        status: 401
      });
    }

    return {
      guestSessionId: guestSession.guestSessionId,
      participantId: `guest:${guestSession.guestSessionId}`,
      role: ROLES.GUEST_USER
    };
  }

  /**
   * Create a route middleware for participant or admin-review access.
   * @param {{ allowAdminReview?: boolean }} options
   */
  return function requireMatchFeedbackAccess({ allowAdminReview = false } = {}) {
    return (request, _response, next) => {
      try {
        const actor =
          resolveRegisteredSession(request, { allowAdminReview }) ??
          resolveGuestSession(request);
        if (!actor) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_AUTHENTICATION_REQUIRED',
            message: 'Sign in or start a guest session before reading powerup feedback.',
            status: 401
          });
        }

        if (actor.role === ROLES.ADMIN) {
          request.matchFeedbackActor = actor;
          next();
          return;
        }

        const matchId = request.params.matchId;
        const requestedParticipantId = readHeader(request, 'x-match-participant-id');
        const participantId =
          requestedParticipantId === actor.participantId ? requestedParticipantId : actor.participantId;

        if (!isKnownParticipant(matchId, participantId)) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can access this feedback context.',
            status: 403
          });
        }

        request.matchFeedbackActor = {
          ...actor,
          participantId
        };
        next();
      } catch (error) {
        next(error);
      }
    };
  };
}
