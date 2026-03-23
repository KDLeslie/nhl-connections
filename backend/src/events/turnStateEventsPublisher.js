/* Purpose: Publish UC-08 turn-state realtime events through the shared in-memory turn channel. */
import {
  createTurnDesyncEvent,
  createTurnPauseEvent,
  createTurnResyncFailedEvent,
  createTurnStateEvent
} from './turnStateEvents.js';

/**
 * Create a realtime turn-state events publisher.
 * @param {{
 *   turnChannel: {
 *     publishTurnGuessEvent: ({ eventType: string, matchId: string, payload: Record<string, unknown> }) => unknown
 *   }
 * }} options
 */
export function createTurnStateEventsPublisher({ turnChannel }) {
  function publish(matchId, event) {
    return turnChannel.publishTurnGuessEvent({
      eventType: event.eventType,
      matchId,
      payload: event.payload
    });
  }

  return {
    publishDesync(input) {
      return publish(input.matchId, createTurnDesyncEvent(input));
    },
    publishPause(input) {
      return publish(input.matchId, createTurnPauseEvent(input));
    },
    publishResyncFailed(input) {
      return publish(input.matchId, createTurnResyncFailedEvent(input));
    },
    publishState(input) {
      return publish(input.matchId, createTurnStateEvent(input));
    }
  };
}
