/* Purpose: Normalize UC-13 participant realtime delivery and resync-required connection state transitions. */

const VALID_CONNECTION_STATES = new Set(['connected', 'reconnected', 'temporarily_disconnected']);

/**
 * Create one participant realtime-state record for UC-13 powerup synchronization.
 * @param {{
 *   connectionState: 'connected' | 'temporarily_disconnected' | 'reconnected',
 *   lastConnectionChangeAt: string,
 *   lastDeliveredStateVersion: number,
 *   matchId: string,
 *   participantId: string,
 *   resyncRequired: boolean
 * }} input
 */
export function createParticipantRealtimeState(input) {
  if (!VALID_CONNECTION_STATES.has(input.connectionState)) {
    throw new TypeError('connectionState must be one of the supported realtime states.');
  }

  if (!Number.isInteger(input.lastDeliveredStateVersion) || input.lastDeliveredStateVersion < 0) {
    throw new TypeError('lastDeliveredStateVersion must be a non-negative integer.');
  }

  return {
    connectionState: input.connectionState,
    lastConnectionChangeAt: input.lastConnectionChangeAt,
    lastDeliveredStateVersion: input.lastDeliveredStateVersion,
    matchId: input.matchId,
    participantId: input.participantId,
    resyncRequired: input.resyncRequired === true
  };
}
