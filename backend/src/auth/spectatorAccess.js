/* Purpose: Authorize registered and guest spectators against active spectator sessions. */
import { ApiError } from '../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../models/guest/guestSessionModel.js';
import { ROLES } from '../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function createUnauthorizedError(message = 'A valid spectator session is required.') {
  return new ApiError({
    errorCode: 'spectator_session_invalid',
    message,
    status: 401
  });
}

function createForbiddenError() {
  return new ApiError({
    errorCode: 'spectator_access_forbidden',
    message: 'You do not have spectator access for this match.',
    status: 403
  });
}

function spectatorIdentity(actor) {
  return actor.accountId ?? actor.guestSessionId ?? null;
}

/**
 * Create spectator-only authorization helpers.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   spectateInviteRepository: {
 *     findActiveSpectatorSession: (options: { matchId: string, spectatorUserId: string }) => Record<string, unknown> | null
 *   }
 * }} options
 */
export function createSpectatorAccessGuard({
  authenticatedSessionModel,
  guestSessionModel,
  spectateInviteRepository
}) {
  function resolveRegisteredActor(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active' || session.role !== ROLES.REGISTERED_USER) {
      throw createUnauthorizedError('A valid registered spectator session is required.');
    }

    return {
      accountId: session.accountId,
      role: ROLES.REGISTERED_USER,
      sessionId
    };
  }

  function resolveGuestActor(request) {
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    const role = readHeader(request, 'x-player-role');
    if (!guestSessionId && role !== ROLES.GUEST_USER) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      role !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw createUnauthorizedError('A valid guest spectator session is required.');
    }

    return {
      guestSessionId,
      role: ROLES.GUEST_USER
    };
  }

  function resolveActor(request) {
    return resolveRegisteredActor(request) ?? resolveGuestActor(request) ?? (() => {
      throw createUnauthorizedError();
    })();
  }

  function authorizeSpectator({ actor, matchId }) {
    const identity = spectatorIdentity(actor);
    if (!identity) {
      throw createForbiddenError();
    }

    const spectatorSession = spectateInviteRepository.findActiveSpectatorSession({
      matchId,
      spectatorUserId: identity
    });

    if (!spectatorSession) {
      throw createForbiddenError();
    }

    return {
      actor: { ...actor },
      spectatorSession
    };
  }

  return {
    authorizeSpectator,
    requireSpectator() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          const authorization = authorizeSpectator({
            actor,
            matchId: request.params.matchId
          });
          request.spectatorActor = authorization.actor;
          request.spectatorSession = authorization.spectatorSession;
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}

