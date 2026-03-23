/* Purpose: Define UC-08 turn-state realtime event names and payload mappers. */

export const TURN_STATE_EVENT_TYPE = Object.freeze({
  DESYNC: 'match.turn.desync',
  PAUSE: 'match.turn.pause',
  RESYNC_FAILED: 'match.turn.resync.failed',
  STATE: 'match.turn.state'
});

/**
 * Create a turn-state snapshot realtime event payload.
 * @param {{
 *   activePlayerId: string,
 *   activePlayerName: string,
 *   matchId: string,
 *   remainingMs: number,
 *   serverTimestamp: string,
 *   turnId: string
 * }} input
 */
export function createTurnStateEvent(input) {
  return {
    eventType: TURN_STATE_EVENT_TYPE.STATE,
    payload: {
      activePlayerId: input.activePlayerId,
      activePlayerName: input.activePlayerName,
      matchId: input.matchId,
      remainingMs: input.remainingMs,
      serverTimestamp: input.serverTimestamp,
      turnId: input.turnId
    }
  };
}

/**
 * Create a desync/reconnect-needed realtime event payload.
 * @param {{
 *   matchId: string,
 *   participantId: string,
 *   resyncRequestedAt: string
 * }} input
 */
export function createTurnDesyncEvent(input) {
  return {
    eventType: TURN_STATE_EVENT_TYPE.DESYNC,
    payload: {
      matchId: input.matchId,
      participantId: input.participantId,
      resyncRequestedAt: input.resyncRequestedAt
    }
  };
}

/**
 * Create a resync-failure realtime event payload.
 * @param {{
 *   errorMessage: string,
 *   matchId: string,
 *   participantId: string,
 *   serverTimestamp: string
 * }} input
 */
export function createTurnResyncFailedEvent(input) {
  return {
    eventType: TURN_STATE_EVENT_TYPE.RESYNC_FAILED,
    payload: {
      errorMessage: input.errorMessage,
      matchId: input.matchId,
      participantId: input.participantId,
      serverTimestamp: input.serverTimestamp
    }
  };
}

/**
 * Create an active-turn pause realtime event payload.
 * @param {{
 *   activePlayerId: string,
 *   matchId: string,
 *   serverTimestamp: string,
 *   statusMessage: string,
 *   turnId: string
 * }} input
 */
export function createTurnPauseEvent(input) {
  return {
    eventType: TURN_STATE_EVENT_TYPE.PAUSE,
    payload: {
      activePlayerId: input.activePlayerId,
      matchId: input.matchId,
      serverTimestamp: input.serverTimestamp,
      statusMessage: input.statusMessage,
      turnId: input.turnId
    }
  };
}
