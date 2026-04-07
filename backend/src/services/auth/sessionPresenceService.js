/* Purpose: Derive advisory online status from recent registered-session activity and throttle heartbeat writes. */

const DEFAULT_HEARTBEAT_THROTTLE_MILLISECONDS = 30 * 1000;
const DEFAULT_ONLINE_WINDOW_MILLISECONDS = 5 * 60 * 1000;

function toTimestampMilliseconds(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getLastSeenAt(session) {
  return session?.lastAuthenticatedAt ?? session?.updatedAt ?? session?.createdAt ?? null;
}

/**
 * Create the shared registered-session presence helper.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   clock: { now: () => Date },
 *   heartbeatThrottleMilliseconds?: number,
 *   onlineWindowMilliseconds?: number
 * }} options
 */
export function createSessionPresenceService({
  authenticatedSessionModel,
  clock,
  heartbeatThrottleMilliseconds = DEFAULT_HEARTBEAT_THROTTLE_MILLISECONDS,
  onlineWindowMilliseconds = DEFAULT_ONLINE_WINDOW_MILLISECONDS
}) {
  return {
    getLastSeenAt(session) {
      return getLastSeenAt(session);
    },
    isOnlineSession(session) {
      if (!session || session.status !== 'active') {
        return false;
      }

      const lastSeenAt = getLastSeenAt(session);
      const lastSeenAtMilliseconds = toTimestampMilliseconds(lastSeenAt);
      if (lastSeenAtMilliseconds === null) {
        return true;
      }

      return clock.now().getTime() - lastSeenAtMilliseconds <= onlineWindowMilliseconds;
    },
    touchSession(session) {
      if (!session || session.status !== 'active' || typeof session.sessionId !== 'string') {
        return session;
      }

      const lastSeenAtMilliseconds = toTimestampMilliseconds(getLastSeenAt(session));
      const now = clock.now();
      const nowMilliseconds = now.getTime();

      if (
        lastSeenAtMilliseconds !== null &&
        nowMilliseconds - lastSeenAtMilliseconds < heartbeatThrottleMilliseconds
      ) {
        return session;
      }

      const nowIso = now.toISOString();
      return authenticatedSessionModel.update({
        ...session,
        lastAuthenticatedAt: nowIso,
        updatedAt: nowIso
      });
    }
  };
}
