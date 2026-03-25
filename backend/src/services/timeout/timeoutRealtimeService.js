/* Purpose: Publish timeout resolution and timer resync realtime events for UC-10 participants. */
import { TIMEOUT_EVENT_TYPE } from '../realtime/eventTypes.js';

/**
 * Create the timeout realtime publisher.
 * @param {{
 *   timeoutEventMapper: ReturnType<import('./timeoutEventMapper.js').createTimeoutEventMapper>,
 *   turnChannel: {
 *     publishTurnGuessEvent: ({ eventType: string, matchId: string, payload: Record<string, unknown> }) => unknown
 *   }
 * }} options
 */
export function createTimeoutRealtimeService({ timeoutEventMapper, turnChannel }) {
  return {
    publishResolved(timeoutResult) {
      return turnChannel.publishTurnGuessEvent({
        eventType: TIMEOUT_EVENT_TYPE.RESOLVED,
        matchId: timeoutResult.matchId,
        payload: timeoutEventMapper.mapResolvedEvent(timeoutResult)
      });
    },
    publishTimerResync({ activeParticipantId, expiresAt, matchId, turnId, version }) {
      return turnChannel.publishTurnGuessEvent({
        eventType: TIMEOUT_EVENT_TYPE.TIMER_RESYNC,
        matchId,
        payload: timeoutEventMapper.mapTimerResyncEvent({
          activeParticipantId,
          expiresAt,
          matchId,
          turnId,
          version
        })
      });
    }
  };
}
