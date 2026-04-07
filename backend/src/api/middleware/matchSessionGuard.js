/* Purpose: Enforce UC-40 realtime participant and review-access session rules. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create the UC-40 realtime match-session guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createMatchSessionGuard({
  authenticatedSessionModel,
  guestSessionModel,
  realtimeMatchService,
  sessionPresenceService = null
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

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      accountId: refreshedSession.accountId,
      role: refreshedSession.role,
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
    if (allowAdmin && readHeader(request, 'x-player-role') === ROLES.ADMIN) {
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

  function readParticipantId(request) {
    return readHeader(request, 'x-match-participant-id') ?? request.query.participantId ?? null;
  }

  return {
    requireParticipant() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          const participantId = readParticipantId(request);
          if (!participantId) {
            throw new ApiError({
              errorCode: 'match_submission_forbidden',
              message: 'An active match participant identifier is required.',
              status: 403
            });
          }

          realtimeMatchService.authorizeActionActor({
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
    requireReviewAccess() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request, {
            allowAdmin: true
          });
          const participantId = readParticipantId(request);
          realtimeMatchService.authorizeReviewActor({
            actor,
            matchId: request.params.matchId,
            participantId
          });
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
