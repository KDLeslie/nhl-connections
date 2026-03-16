/* Purpose: Record delivery, moderation, rate-limit, and reconnect diagnostics for UC-23. */
import { cloneChatValue } from './chatTypes.js';

/**
 * Create the chat metrics recorder.
 */
export function createChatMetrics() {
  const events = [];

  function record(event) {
    events.push(cloneChatValue(event));
    return cloneChatValue(event);
  }

  return {
    listEvents() {
      return events.map(cloneChatValue);
    },
    recordDeliveryLatency({ deliverySequence, latencyMilliseconds, lobbyId, messageId }) {
      return record({
        deliverySequence,
        latencyMilliseconds,
        lobbyId,
        messageId,
        type: 'delivery_latency'
      });
    },
    recordModerationBlock({ lobbyId, matchedTerm, playerId }) {
      return record({
        lobbyId,
        matchedTerm,
        playerId,
        type: 'moderation_block'
      });
    },
    recordRateLimit({ cooldownEndsAt, lobbyId, playerId, retryAfterSeconds }) {
      return record({
        cooldownEndsAt,
        lobbyId,
        playerId,
        retryAfterSeconds,
        type: 'rate_limit'
      });
    },
    recordResendFailure({ clientMessageId, errorCode, lobbyId, playerId }) {
      return record({
        clientMessageId,
        errorCode,
        lobbyId,
        playerId,
        type: 'reconnect_resend_failure'
      });
    }
  };
}
