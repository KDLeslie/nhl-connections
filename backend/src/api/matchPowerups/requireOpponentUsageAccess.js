/* Purpose: Enforce UC-16 participant-scoped opponent usage access while keeping admin visibility non-live and review-only. */

import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';
import { ApiError } from '../error-handler.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create middleware factory for UC-16 opponent usage route access.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>,
 *   opponentPowerupUsageService: ReturnType<import('../../services/matchPowerups/opponentPowerupUsageService.js').createOpponentPowerupUsageService>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createRequireOpponentUsageAccess({
  authenticatedSessionModel,
  guestSessionModel,
  matchPowerupActivationService,
  opponentPowerupUsageService,
  sessionPresenceService = null
}) {
  function isKnownParticipant(matchId, participantId) {
    return (
      opponentPowerupUsageService.hasMatchParticipant({ matchId, participantId }) ||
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
        errorCode: 'MATCH_OPPONENT_USAGE_AUTHENTICATION_REQUIRED',
        message: 'A valid active session is required for opponent usage routes.',
        status: 401
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    if (session.role === ROLES.ADMIN) {
      if (!allowAdminReview || readHeader(request, 'x-opponent-usage-review-mode') !== 'admin') {
        throw new ApiError({
          errorCode: 'MATCH_OPPONENT_USAGE_ADMIN_REVIEW_REQUIRED',
          message: 'Admin access requires the approved non-live review path.',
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
        errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
        message: 'Only registered or guest match participants can access opponent usage routes.',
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
        errorCode: 'MATCH_OPPONENT_USAGE_AUTHENTICATION_REQUIRED',
        message: 'An active guest session is required for opponent usage routes.',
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
   * Create route middleware for participant and admin-review access.
   * @param {{ allowAdminReview?: boolean }} options
   */
  return function requireOpponentUsageAccess({ allowAdminReview = false } = {}) {
    return (request, _response, next) => {
      try {
        const actor =
          resolveRegisteredSession(request, { allowAdminReview }) ??
          resolveGuestSession(request);

        if (!actor) {
          throw new ApiError({
            errorCode: 'MATCH_OPPONENT_USAGE_AUTHENTICATION_REQUIRED',
            message: 'Sign in or start a guest session before reading opponent usage.',
            status: 401
          });
        }

        if (actor.role === ROLES.ADMIN) {
          request.opponentUsageActor = actor;
          next();
          return;
        }

        const matchId = request.params.matchId;
        const requestedParticipantId = readHeader(request, 'x-match-participant-id');
        const participantId = requestedParticipantId === actor.participantId
          ? requestedParticipantId
          : actor.participantId;

        if (!isKnownParticipant(matchId, participantId)) {
          throw new ApiError({
            errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can access this opponent usage context.',
            status: 403
          });
        }

        request.opponentUsageActor = {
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
