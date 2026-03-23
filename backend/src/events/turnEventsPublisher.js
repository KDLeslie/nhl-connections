/* Purpose: Publish UC-07 turn-guess realtime events through the shared in-memory turn channel. */
import {
  createAcceptedTurnEvent,
  createRateLimitedTurnEvent,
  createRejectedTurnEvent,
  createTimerTickTurnEvent,
  createValidationPendingTurnEvent
} from './turnEvents.js';

/**
 * Create a realtime turn-events publisher.
 * @param {{
 *   turnChannel: {
 *     publishTurnGuessEvent: ({ eventType: string, matchId: string, payload: Record<string, unknown> }) => unknown
 *   }
 * }} options
 */
export function createTurnEventsPublisher({ turnChannel }) {
  function publish(matchId, event) {
    return turnChannel.publishTurnGuessEvent({
      eventType: event.eventType,
      matchId,
      payload: event.payload
    });
  }

  return {
    publishAccepted(input) {
      return publish(input.matchId, createAcceptedTurnEvent(input));
    },
    publishRateLimited(input) {
      return publish(input.matchId, createRateLimitedTurnEvent(input));
    },
    publishRejected(input) {
      return publish(input.matchId, createRejectedTurnEvent(input));
    },
    publishTimerTick(input) {
      return publish(input.matchId, createTimerTickTurnEvent(input));
    },
    publishValidationPending(input) {
      return publish(input.matchId, createValidationPendingTurnEvent(input));
    }
  };
}
