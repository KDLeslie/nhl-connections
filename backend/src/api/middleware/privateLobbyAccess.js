/* Purpose: Authorize guest and registered sessions for invite-link private-lobby joins. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';
import { resolveRegisteredPlayerDisplayName } from '../../services/registeredPlayerDisplayName.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create the private-lobby join access guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createPrivateLobbyAccessGuard({
  authenticatedSessionModel,
  guestSessionModel,
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  sessionPresenceService = null
}) {
  function resolveRegisteredPlayer(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'UNAUTHORIZED',
        message: 'Sign in or start a guest session before joining a private lobby.',
        status: 401
      });
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'FORBIDDEN',
        message: 'This session role is not allowed to join private lobbies.',
        status: 403
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      accountId: refreshedSession.accountId,
      displayName: resolveRegisteredPlayerDisplayName({
        accountId: refreshedSession.accountId,
        fallback: 'Registered player',
        playerAccountModel
      }),
      playerId: `account:${refreshedSession.accountId}`,
      role: ROLES.REGISTERED_USER,
      sessionId
    };
  }

  function resolveGuestPlayer(request) {
    const playerRole = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    if (playerRole !== ROLES.GUEST_USER && !guestSessionId) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw new ApiError({
        errorCode: 'UNAUTHORIZED',
        message: 'Sign in or start a guest session before joining a private lobby.',
        status: 401
      });
    }

    return {
      displayName:
        session.playerState?.displayAlias ??
        `Guest-${guestSessionId.slice(-6)}`,
      guestSessionId,
      playerId: `guest:${guestSessionId}`,
      role: ROLES.GUEST_USER
    };
  }

  return {
    requireJoinAccess() {
      return (request, _response, next) => {
        try {
          request.privateLobbyPlayer =
            resolveRegisteredPlayer(request) ??
            resolveGuestPlayer(request) ??
            (() => {
              throw new ApiError({
                errorCode: 'UNAUTHORIZED',
                message: 'Sign in or start a guest session before joining a private lobby.',
                status: 401
              });
            })();
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
