/* Purpose: Enforce ranked-entry role and ownership policy for UC-28 queue requests. */
import { ApiError } from '../../api/error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function createForbiddenError(message) {
  return new ApiError({
    errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
    message,
    status: 403
  });
}

/**
 * Create ranked-matchmaking request policy helpers.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>
 * }} options
 */
export function createRankedMatchmakingRequestPolicy({
  authenticatedSessionModel,
  guestSessionModel
}) {
  function resolveRegisteredSession(request) {
    const sessionId = readHeader(request, 'x-session-id');
    const session = sessionId ? authenticatedSessionModel.findById(sessionId) : null;

    if (!session || session.status !== 'active') {
      throw createForbiddenError('Only registered accounts can enter ranked matchmaking.');
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw createForbiddenError('Only registered accounts can enter ranked matchmaking.');
    }

    return {
      accountId: session.accountId,
      playerId: `account:${session.accountId}`,
      role: session.role,
      sessionId: session.sessionId
    };
  }

  function assertGuestNotEligible(request) {
    const playerRole = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');

    if (playerRole !== ROLES.GUEST_USER && !guestSessionId) {
      return;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole === ROLES.GUEST_USER &&
      session &&
      session.role === ROLES.GUEST_USER &&
      session.status !== GUEST_SESSION_STATUS.TERMINATED
    ) {
      throw createForbiddenError('Guest sessions are not eligible for ranked matchmaking.');
    }
  }

  return {
    evaluateRankedEntry(request) {
      try {
        assertGuestNotEligible(request);
        const session = resolveRegisteredSession(request);
        return {
          allowed: true,
          session
        };
      } catch (error) {
        if (error instanceof ApiError) {
          return {
            allowed: false,
            body: {
              errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
              message: error.message,
              queueRequestCreated: false
            },
            status: error.status
          };
        }

        throw error;
      }
    },
    resolveOwnedRequestSession(request, targetRequest) {
      const session = resolveRegisteredSession(request);
      if (targetRequest.playerId !== session.playerId) {
        throw createForbiddenError('You can only read or close your own ranked queue request.');
      }

      return session;
    }
  };
}
