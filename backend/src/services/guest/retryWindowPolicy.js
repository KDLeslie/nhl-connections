/* Purpose: Centralize the quantified one-attempt, three-minute retry-window rules for guest start failures. */

export const RETRY_WINDOW_MILLISECONDS = 3 * 60 * 1000;
export const RETRY_WINDOW_ALLOWED_ATTEMPTS = 1;

/**
 * Return a stable retry-window policy helper.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createRetryWindowPolicy({ clock }) {
  return {
    /**
     * Describe the current retry window for a guest session.
     * @param {{
     *   retryAttemptCount: number,
     *   retryWindowExpiresAt: string | null
     * }} session
     */
    describe(session) {
      if (!session.retryWindowExpiresAt) {
        return null;
      }

      const expiresAt = new Date(session.retryWindowExpiresAt);
      const millisecondsRemaining = Math.max(0, expiresAt.getTime() - clock.now().getTime());
      const expiresInSeconds = Math.ceil(millisecondsRemaining / 1000);

      return {
        allowedAttempts: RETRY_WINDOW_ALLOWED_ATTEMPTS,
        expiresInSeconds,
        remainingAttempts: Math.max(
          0,
          RETRY_WINDOW_ALLOWED_ATTEMPTS - Number(session.retryAttemptCount ?? 0)
        )
      };
    },
    /**
     * Return true when the session retry window has expired.
     * @param {{ retryWindowExpiresAt: string | null }} session
     */
    isExpired(session) {
      if (!session.retryWindowExpiresAt) {
        return false;
      }

      return new Date(session.retryWindowExpiresAt).getTime() <= clock.now().getTime();
    },
    openWindow() {
      const openedAt = clock.now();
      const expiresAt = new Date(openedAt.getTime() + RETRY_WINDOW_MILLISECONDS);

      return {
        retryWindowExpiresAt: expiresAt.toISOString(),
        retryWindowOpenedAt: openedAt.toISOString()
      };
    }
  };
}
