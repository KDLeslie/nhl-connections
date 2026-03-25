/* Purpose: Enforce UC-10 timeout visibility and resolution authorization across registered and guest match actors. */
import { ApiError } from '../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../models/guest/guestSessionModel.js';
import { ROLES } from '../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create timeout authorization middleware.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchRuntimeService: ReturnType<import('../services/validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createTimeoutAuthz({
  authenticatedSessionModel,
  guestSessionModel,
  matchRuntimeService
}) {
  function resolveRegisteredActor(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'match_session_invalid',
        message: 'A valid registered match session is required.',
        status: 401
      });
    }

    return {
      accountId: session.accountId,
      role: session.role,
      sessionId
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
        errorCode: 'match_session_invalid',
        message: 'A valid guest match session is required.',
        status: 401
      });
    }

    return {
      guestSessionId,
      role: ROLES.GUEST_USER
    };
  }

  function resolveActor(request) {
    const role = readHeader(request, 'x-player-role');
    if (role === ROLES.ADMIN) {
      return {
        role: ROLES.ADMIN
      };
    }

    return resolveRegisteredActor(request) ?? resolveGuestActor(request) ?? (() => {
      throw new ApiError({
        errorCode: 'match_session_invalid',
        message: 'A valid match session is required.',
        status: 401
      });
    })();
  }

  function resolveParticipantId(request) {
    const participantId = readHeader(request, 'x-match-participant-id');
    if (!participantId) {
      throw new ApiError({
        errorCode: 'match_submission_forbidden',
        message: 'A match participant identifier is required.',
        status: 403
      });
    }

    return participantId;
  }

  return {
    requireResolutionPermission() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          if (actor.role === ROLES.ADMIN) {
            request.timeoutActor = actor;
            request.timeoutParticipant = null;
            next();
            return;
          }

          const participantId = resolveParticipantId(request);
          matchRuntimeService.authorizeParticipantActor({
            actor,
            matchId: request.params.matchId,
            participantId
          });

          const match = matchRuntimeService.getMatch(request.params.matchId);
          if (!match) {
            throw new ApiError({
              errorCode: 'match_not_found',
              message: `No active match exists for ${request.params.matchId}.`,
              status: 404
            });
          }

          if (match.activeTurnParticipantId !== participantId) {
            throw new ApiError({
              errorCode: 'turn_not_owned_by_participant',
              message: 'Only the active participant can trigger timeout resolution.',
              status: 409
            });
          }

          request.timeoutActor = actor;
          request.timeoutParticipant = {
            participantId
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    },
    requireVisibility() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          if (actor.role === ROLES.ADMIN) {
            request.timeoutActor = actor;
            request.timeoutParticipant = null;
            next();
            return;
          }

          const participantId = resolveParticipantId(request);
          matchRuntimeService.authorizeParticipantActor({
            actor,
            matchId: request.params.matchId,
            participantId
          });

          request.timeoutActor = actor;
          request.timeoutParticipant = {
            participantId
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
