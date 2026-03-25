/* Purpose: Validate query shape and match-scoped session authorization for UC-027 participant-rating requests. */
import { ApiError } from '../../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { MATCH_PARTICIPANT_RATING_PHASES, MATCH_PARTICIPANT_RATING_REQUEST_SOURCES } from '../../models/matchParticipantRatings/matchParticipantRatingViewRequestModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function buildSessionInvalidError(message) {
  return new ApiError({
    errorCode: 'MATCH_PARTICIPANT_RATINGS_SESSION_INVALID',
    message,
    status: 401
  });
}

/**
 * Create policy helpers for match-participant-rating route inputs and access control.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createMatchParticipantRatingsRequestPolicy({
  authenticatedSessionModel,
  guestSessionModel,
  matchRuntimeService
}) {
  function resolveRegisteredSession(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw buildSessionInvalidError('A valid session is required to view participant ratings.');
    }

    if (session.role === ROLES.ADMIN) {
      throw new ApiError({
        errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
        message: 'Admin sessions do not have a live opponent-rating spectator override.',
        status: 403
      });
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
        message: 'This session role is not allowed to view live participant ratings.',
        status: 403
      });
    }

    return {
      accountId: session.accountId,
      playerType: ROLES.REGISTERED_USER,
      sessionId
    };
  }

  function resolveGuestSession(request) {
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    const roleHeader = readHeader(request, 'x-player-role');

    if (!guestSessionId && !roleHeader) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      roleHeader !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status === GUEST_SESSION_STATUS.TERMINATED
    ) {
      throw buildSessionInvalidError(
        'A valid guest session is required to view match participant ratings.'
      );
    }

    return {
      guestSessionId: session.guestSessionId,
      playerType: ROLES.GUEST_USER
    };
  }

  return {
    assertPhase(phase) {
      const normalizedPhase = typeof phase === 'string' ? phase.trim() : '';
      if (!MATCH_PARTICIPANT_RATING_PHASES.includes(normalizedPhase)) {
        throw new ApiError({
          errorCode: 'MATCH_PARTICIPANT_RATINGS_INVALID_PHASE',
          message: 'phase must be one of pre_match or in_match.',
          status: 400
        });
      }

      return normalizedPhase;
    },
    assertSource(source) {
      const normalizedSource = typeof source === 'string' ? source.trim() : '';
      if (!MATCH_PARTICIPANT_RATING_REQUEST_SOURCES.includes(normalizedSource)) {
        throw new ApiError({
          errorCode: 'MATCH_PARTICIPANT_RATINGS_INVALID_SOURCE',
          message:
            'source must be one of roster_open, panel_open, panel_refresh, manual_retry, auto_retry, or reconnect_reload.',
          status: 400
        });
      }

      return normalizedSource;
    },
    authorizeMatchParticipant(request) {
      const actor = resolveRegisteredSession(request) ?? resolveGuestSession(request);

      if (!actor) {
        throw buildSessionInvalidError('A valid session is required to view participant ratings.');
      }

      const participantId = readHeader(request, 'x-match-participant-id');
      if (!participantId) {
        throw new ApiError({
          errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
          message: 'An active match participant identifier is required.',
          status: 403
        });
      }

      const authorization = matchRuntimeService.authorizeParticipantActor({
        actor: {
          ...(actor.playerType === ROLES.REGISTERED_USER
            ? {
                accountId: actor.accountId
              }
            : {
                guestSessionId: actor.guestSessionId
              }),
          role: actor.playerType
        },
        matchId: request.params.matchId,
        participantId
      });

      return {
        actor,
        participant: authorization.participant
      };
    }
  };
}
