/* Purpose: Resolve UC-41 caller identity for player-owned and admin matchmaking endpoints. */
import { ROLES } from '../../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create matchmaking access-control helpers.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../../models/guest/guestSessionModel.js').createGuestSessionModel>
 * }} options
 */
export function createMatchmakingAccessControl({
  authenticatedSessionModel,
  guestSessionModel
}) {
  function resolveRegisteredSession(request) {
    const sessionId = readHeader(request, 'x-session-id');
    const session = sessionId ? authenticatedSessionModel.findById(sessionId) : null;

    if (!session || session.status !== 'active') {
      return null;
    }

    return {
      accountId: session.accountId,
      playerId: `account:${session.accountId}`,
      requestedMode:
        typeof request.body?.requestedMode === 'string' ? request.body.requestedMode : 'head_to_head',
      role: session.role,
      sessionId: session.sessionId,
      sessionKey: `registered:${session.sessionId}`
    };
  }

  function resolveGuestSession(request) {
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;

    if (!session || session.status === 'terminated') {
      return null;
    }

    return {
      playerId: `guest:${session.guestSessionId}`,
      requestedMode:
        typeof request.body?.requestedMode === 'string' ? request.body.requestedMode : 'head_to_head',
      role: ROLES.GUEST_USER,
      sessionId: session.guestSessionId,
      sessionKey: `guest:${session.guestSessionId}`
    };
  }

  return {
    requireAdmin(request) {
      const session = resolveRegisteredSession(request);
      if (!session || session.role !== ROLES.ADMIN) {
        return null;
      }

      return session;
    },
    resolvePlayerSession(request) {
      return resolveRegisteredSession(request) ?? resolveGuestSession(request);
    }
  };
}
