/* Purpose: Store temporary guest-session lifecycle and guest player state for the guest-play flow. */
import { randomUUID } from 'node:crypto';

export const GUEST_SESSION_STATUS = Object.freeze({
  ACTIVE: 'active',
  INITIALIZING: 'initializing',
  RETRY_PENDING: 'retry_pending',
  TERMINATED: 'terminated'
});

export const GUEST_TERMINATION_REASONS = Object.freeze({
  CREATION_FAILED: 'creation_failed',
  PLAYER_EXIT: 'player_exit',
  RETRY_FAILED: 'retry_failed',
  RETRY_WINDOW_EXPIRED: 'retry_window_expired'
});

/**
 * Clone persisted session state before returning it to callers.
 * @param {Record<string, unknown> | null} value
 * @returns {Record<string, unknown> | null}
 */
function clone(value) {
  return value ? structuredClone(value) : null;
}

/**
 * Create the in-memory guest-session model used by the temporary session domain.
 */
export function createGuestSessionModel() {
  const sessions = new Map();

  return {
    /**
     * Persist a new guest session.
     * @param {{
     *   createdAt: string,
     *   guestSessionId?: string,
     *   modeAccess: string[],
     *   preferredMode: string,
     *   role: 'guest_user'
     * }} payload
     */
    create({
      createdAt,
      guestSessionId = `guest_${randomUUID()}`,
      modeAccess,
      preferredMode,
      role
    }) {
      const session = {
        createdAt,
        currentGameSessionId: null,
        guestCredentials: {
          sessionToken: guestSessionId
        },
        guestSessionId,
        lastActivityAt: createdAt,
        modeAccess: [...modeAccess],
        playerState: {
          currentMatchStateRef: null,
          displayAlias: `Guest-${guestSessionId.slice(-6)}`,
          modeAccess: [...modeAccess],
          updatedAt: createdAt
        },
        preferredMode,
        retryAttemptCount: 0,
        retryWindowExpiresAt: null,
        retryWindowOpenedAt: null,
        role,
        safeRetryStateReadyAt: null,
        status: GUEST_SESSION_STATUS.ACTIVE,
        terminationReason: null
      };

      sessions.set(guestSessionId, session);
      return clone(session);
    },
    countAll() {
      return sessions.size;
    },
    /**
     * Find a guest session by ID.
     * @param {string} guestSessionId
     */
    findById(guestSessionId) {
      return clone(sessions.get(guestSessionId) ?? null);
    },
    has(guestSessionId) {
      return sessions.has(guestSessionId);
    },
    listAll() {
      return [...sessions.values()].map((session) => clone(session));
    },
    /**
     * Replace an existing guest session.
     * @param {string} guestSessionId
     * @param {(session: Record<string, unknown>) => Record<string, unknown>} updater
     */
    update(guestSessionId, updater) {
      const currentSession = sessions.get(guestSessionId);
      if (!currentSession) {
        return null;
      }

      const nextSession = updater(clone(currentSession));
      sessions.set(guestSessionId, nextSession);
      return clone(nextSession);
    }
  };
}
