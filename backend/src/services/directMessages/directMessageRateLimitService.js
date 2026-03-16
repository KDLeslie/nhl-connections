/* Purpose: Apply UC-24 sender rate-limit policy using persistent SQLite-backed state. */
import { createMessageRateLimitState } from '../../models/directMessages/MessageRateLimitState.js';

/**
 * Create the direct-message rate-limit service.
 * @param {{
 *   clock?: { now: () => Date },
 *   directMessageRepository: ReturnType<import('./directMessageRepository.js').createDirectMessageRepository>,
 *   policy: ReturnType<import('../../models/directMessages/DirectMessageRetentionPolicy.js').createDirectMessageRetentionPolicy>
 * }} options
 */
export function createDirectMessageRateLimitService({
  clock = { now: () => new Date() },
  directMessageRepository,
  policy
}) {
  return {
    consume({ senderId }) {
      const now = clock.now();
      const nowIso = now.toISOString();
      const currentState = directMessageRepository.getRateLimitState(senderId);

      if (
        !currentState ||
        new Date(currentState.windowEndsAt).getTime() <= now.getTime()
      ) {
        const nextState = createMessageRateLimitState({
          acceptedMessageCount: 1,
          blockedUntil: null,
          senderId,
          windowEndsAt: new Date(
            now.getTime() + policy.rateLimitWindowSeconds * 1000
          ).toISOString(),
          windowStartedAt: nowIso
        });
        directMessageRepository.saveRateLimitState(nextState);
        return {
          allowed: true,
          state: nextState
        };
      }

      if (
        currentState.blockedUntil &&
        new Date(currentState.blockedUntil).getTime() > now.getTime()
      ) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            Math.ceil((new Date(currentState.blockedUntil).getTime() - now.getTime()) / 1000),
            0
          ),
          state: currentState
        };
      }

      const acceptedMessageCount = currentState.acceptedMessageCount + 1;
      const blockedUntil =
        acceptedMessageCount > policy.rateLimitMaxAccepted
          ? currentState.windowEndsAt
          : null;
      const nextState = createMessageRateLimitState({
        acceptedMessageCount,
        blockedUntil,
        senderId,
        windowEndsAt: currentState.windowEndsAt,
        windowStartedAt: currentState.windowStartedAt
      });
      directMessageRepository.saveRateLimitState(nextState);

      if (blockedUntil) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            Math.ceil((new Date(blockedUntil).getTime() - now.getTime()) / 1000),
            0
          ),
          state: nextState
        };
      }

      return {
        allowed: true,
        state: nextState
      };
    }
  };
}

