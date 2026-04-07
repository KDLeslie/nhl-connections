/* Purpose: Enforce UC-42 session and RBAC access rules for sync channels and diagnostics endpoints. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create one sync access-control guard set.
 * @param {{
 *   authenticatedSessionModel?: { findById: (id: string) => Record<string, unknown> | null },
 *   guestSessionModel?: { findById: (id: string) => Record<string, unknown> | null },
 *   participantLookup?: { isParticipant: (options: { actor: Record<string, unknown>, matchId: string, participantId?: string | null }) => boolean },
 *   reviewLookup?: { canReview: (options: { actor: Record<string, unknown>, matchId: string, participantId?: string | null }) => boolean },
 *   sessionPresenceService?: { touchSession: (session: Record<string, unknown>) => Record<string, unknown> | null } | null
 * }} options
 */
export function createSyncAccessControl({
  authenticatedSessionModel = {
    findById() {
      return null;
    }
  },
  guestSessionModel = {
    findById() {
      return null;
    }
  },
  participantLookup = {
    isParticipant() {
      return false;
    }
  },
  reviewLookup = {
    canReview({ actor }) {
      return actor.role === ROLES.ADMIN;
    }
  },
  sessionPresenceService = null
} = {}) {
  function resolveRegisteredActor(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'sync_authentication_required',
        message: 'A valid registered session is required for synchronization access.',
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
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    const role = readHeader(request, 'x-player-role');
    if (!guestSessionId && role !== ROLES.GUEST_USER) {
      return null;
    }

    const session = guestSessionModel.findById(guestSessionId ?? '');
    if (!session || session.status !== GUEST_SESSION_STATUS.ACTIVE || role !== ROLES.GUEST_USER) {
      throw new ApiError({
        errorCode: 'sync_authentication_required',
        message: 'A valid guest session is required for synchronization access.',
        status: 401
      });
    }

    return {
      guestSessionId,
      role
    };
  }

  function resolveActor(request, { allowAdmin = false } = {}) {
    const adminRole = readHeader(request, 'x-player-role');
    if (allowAdmin && adminRole === ROLES.ADMIN) {
      return {
        role: ROLES.ADMIN
      };
    }

    return resolveRegisteredActor(request) ?? resolveGuestActor(request) ?? (() => {
      throw new ApiError({
        errorCode: 'sync_authentication_required',
        message: 'A valid synchronization session is required.',
        status: 401
      });
    })();
  }

  function ensureParticipantAccess(request, actor) {
    const participantId = readHeader(request, 'x-match-participant-id') ?? request.query.participantId ?? null;
    if (!participantLookup.isParticipant({
      actor,
      matchId: request.params.matchId,
      participantId
    })) {
      throw new ApiError({
        errorCode: 'sync_access_forbidden',
        message: 'Only active match participants may subscribe to synchronization channels.',
        status: 403
      });
    }

    request.syncActor = actor;
    request.syncParticipant = participantId ? { participantId } : null;
  }

  return {
    requireDiagnosticsAccess() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request, {
            allowAdmin: true
          });
          const participantId = readHeader(request, 'x-match-participant-id') ?? request.query.playerId ?? null;
          if (
            !reviewLookup.canReview({
              actor,
              matchId: request.params.matchId,
              participantId
            })
          ) {
            throw new ApiError({
              errorCode: 'sync_access_forbidden',
              message: 'This session cannot review synchronization diagnostics for the requested match.',
              status: 403
            });
          }

          request.syncActor = actor;
          request.syncParticipant = participantId ? { participantId } : null;
          next();
        } catch (error) {
          next(error);
        }
      };
    },
    requireMatchSubscription() {
      return (request, _response, next) => {
        try {
          const actor = resolveActor(request);
          ensureParticipantAccess(request, actor);
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
