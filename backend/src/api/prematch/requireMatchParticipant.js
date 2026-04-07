/* Purpose: Enforce UC-12 participant ownership for pre-match loadout routes across guest and registered sessions. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create participant-ownership guard middleware for UC-12 routes.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   prematchPowerupLoadoutService: ReturnType<import('../../services/matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createRequireMatchParticipant({
  authenticatedSessionModel,
  guestSessionModel,
  prematchPowerupLoadoutService,
  sessionPresenceService = null
}) {
  function resolveRegisteredSession(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'PREMATCH_AUTHENTICATION_REQUIRED',
        message: 'A valid active session is required for pre-match powerup selection.',
        status: 401
      });
    }

    if (session.role === ROLES.ADMIN) {
      throw new ApiError({
        errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
        message: 'Administrators cannot override participant pre-match loadout choices.',
        status: 403
      });
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
        message: 'Only match participants may access pre-match loadout routes.',
        status: 403
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      participantId: `account:${refreshedSession.accountId}`,
      participantRole: ROLES.REGISTERED_USER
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
        errorCode: 'PREMATCH_AUTHENTICATION_REQUIRED',
        message: 'An active guest session is required for pre-match powerup selection.',
        status: 401
      });
    }

    return {
      participantId: `guest:${guestSession.guestSessionId}`,
      participantRole: ROLES.GUEST_USER
    };
  }

  return (request, _response, next) => {
    try {
      const actor = resolveRegisteredSession(request) ?? resolveGuestSession(request);
      if (!actor) {
        throw new ApiError({
          errorCode: 'PREMATCH_AUTHENTICATION_REQUIRED',
          message: 'Sign in or start a guest session before selecting pre-match powerups.',
          status: 401
        });
      }

      if (
        !prematchPowerupLoadoutService.hasSetupSession({
          matchId: request.params.matchId,
          participantId: actor.participantId
        })
      ) {
        throw new ApiError({
          errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
          message: 'Only the assigned participant may access this pre-match loadout.',
          status: 403
        });
      }

      request.prematchParticipant = actor;
      next();
    } catch (error) {
      next(error);
    }
  };
}
