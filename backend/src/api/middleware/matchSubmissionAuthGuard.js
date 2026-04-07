/* Purpose: Enforce active-match session and evidence-review access rules for UC-35 routes. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create the UC-35 match-submission auth guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchRuntimeService: ReturnType<import('../../services/validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null,
 *   spectatorInputGuard?: ReturnType<import('../../services/match/spectatorInputGuard.js').createSpectatorInputGuard>
 * }} options
 */
export function createMatchSubmissionAuthGuard({
  authenticatedSessionModel,
  guestSessionModel,
  matchRuntimeService,
  sessionPresenceService = null,
  spectatorInputGuard = {
    assertNotSpectator() {
      return null;
    }
  }
}) {
  function resolveRegisteredActor(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active' || session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'match_session_invalid',
        message: 'A valid registered match session is required.',
        status: 401
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      accountId: refreshedSession.accountId,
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

  function resolveActor(request, { allowAdmin = false } = {}) {
    const playerRole = readHeader(request, 'x-player-role');

    if (allowAdmin && playerRole === ROLES.ADMIN) {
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

  return {
    requireActiveParticipant() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          spectatorInputGuard.assertNotSpectator({
            actor,
            matchId: request.params.matchId
          });
          const participantId = readHeader(request, 'x-match-participant-id');

          if (!participantId) {
            throw new ApiError({
              errorCode: 'match_submission_forbidden',
              message: 'An active match participant identifier is required.',
              status: 403
            });
          }

          matchRuntimeService.authorizeParticipantActor({
            actor,
            matchId: request.params.matchId,
            participantId
          });
          request.matchActor = actor;
          request.matchParticipant = {
            participantId
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    },
    requireEvidenceViewer() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request, { allowAdmin: true });
          const participantId = readHeader(request, 'x-match-participant-id');
          request.matchActor = actor;
          request.matchParticipant = participantId ? { participantId } : null;
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
