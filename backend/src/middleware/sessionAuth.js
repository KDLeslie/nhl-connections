/* Purpose: Resolve UC-05 join-session identity for guest and registered players from request headers. */
import { JOIN_REJECTION_REASONS, createJoinFlowError } from '../api/errors/joinErrors.js';
import { GUEST_SESSION_STATUS } from '../models/guest/guestSessionModel.js';
import { ROLES } from '../security/roles.js';
import { resolveRegisteredPlayerDisplayName } from '../services/registeredPlayerDisplayName.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create middleware for resolving a join-capable session.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   sessionPresenceService?: ReturnType<import('../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createSessionAuthMiddleware({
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
      throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
        message: 'Sign in before joining a match.'
      });
    }

    if (![ROLES.REGISTERED_USER, ROLES.ADMIN].includes(session.role)) {
      throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
        message: 'This role is not allowed to join live matches.'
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
      playerIdentity: `account:${refreshedSession.accountId}`,
      role: refreshedSession.role,
      sessionId,
      sessionType: 'registered'
    };
  }

  function resolveGuestPlayer(request) {
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    const playerRole = readHeader(request, 'x-player-role');
    if (!guestSessionId && !playerRole) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
        message: 'Start a guest session before joining a match.'
      });
    }

    return {
      displayName:
        session.playerState?.displayAlias ??
        `Guest-${guestSessionId.slice(-6)}`,
      guestSessionId,
      playerIdentity: `guest:${guestSessionId}`,
      role: ROLES.GUEST_USER,
      sessionType: 'guest'
    };
  }

  return {
    requireSession() {
      return (request, _response, next) => {
        try {
          request.joinPlayer =
            resolveRegisteredPlayer(request) ??
            resolveGuestPlayer(request) ??
            (() => {
              throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
                message: 'Sign in or start a guest session before joining a match.'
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
