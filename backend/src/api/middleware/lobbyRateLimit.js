/* Purpose: Apply a small per-session rate limit to UC-17 lobby-management routes and expose retry metadata. */
import { ApiError } from '../error-handler.js';
import { LOBBY_LIMITS } from '../../config/lobby.js';
import { LOBBY_ERROR_CODES } from '../../types/lobby.js';

/**
 * Create the private-lobby rate-limit middleware.
 * @param {{
 *   clock?: { now: () => Date },
 *   limit?: number,
 *   windowMilliseconds?: number
 * }} options
 */
export function createLobbyRateLimitMiddleware({
  clock = { now: () => new Date() },
  limit = LOBBY_LIMITS.rateLimit.requestsPerWindow,
  windowMilliseconds = LOBBY_LIMITS.rateLimit.windowMilliseconds
} = {}) {
  const timestampsBySessionId = new Map();

function getIdentityKey(request) {
  const sessionId = request.headers['x-session-id'];
  if (typeof sessionId === 'string' && sessionId.trim().length > 0) {
    return sessionId.trim();
  }

  const guestSessionId = request.headers['x-guest-session-id'];
  if (typeof guestSessionId === 'string' && guestSessionId.trim().length > 0) {
    return `guest:${guestSessionId.trim()}`;
  }

  return 'anonymous';
}

  return {
    limitBySession() {
      return (request, _response, next) => {
        const identityKey = getIdentityKey(request);
        const now = clock.now().getTime();
        const recentTimestamps = (timestampsBySessionId.get(identityKey) ?? []).filter(
          (timestamp) => now - timestamp < windowMilliseconds
        );

        if (recentTimestamps.length >= limit) {
          const oldestTimestamp = recentTimestamps[0];
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((windowMilliseconds - (now - oldestTimestamp)) / 1000)
          );

          next(new ApiError({
            errorCode: LOBBY_ERROR_CODES.REQUEST_RATE_LIMITED,
            message: 'Too many lobby requests were sent in a short period. Please retry shortly.',
            retryAfterSeconds,
            retryable: true,
            status: 429
          }));
          return;
        }

        recentTimestamps.push(now);
        timestampsBySessionId.set(identityKey, recentTimestamps);
        next();
      };
    }
  };
}
