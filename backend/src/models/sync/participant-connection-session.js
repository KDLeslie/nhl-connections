/* Purpose: Track UC-42 participant connection state, reconnect deadline, and last applied authoritative version. */
import { RECONNECT_WINDOW_MS } from './sync-policy-profile.js';

export const CONNECTION_STATES = Object.freeze({
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  RECONNECTING: 'reconnecting'
});

function assertStateVersion(value) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error('lastAppliedVersion must be a non-negative integer.');
  }
}

/**
 * Create one participant connection session record.
 * @param {{
 *   connectionState?: 'connected' | 'reconnecting' | 'disconnected',
 *   disconnectDetectedAt?: string | null,
 *   lastAppliedVersion?: number,
 *   lastResyncAt?: string | null,
 *   matchId: string,
 *   playerId: string,
 *   reconnectDeadlineAt?: string | null
 * }} input
 */
export function createParticipantConnectionSession({
  connectionState = CONNECTION_STATES.CONNECTED,
  disconnectDetectedAt = null,
  lastAppliedVersion = 0,
  lastResyncAt = null,
  matchId,
  playerId,
  reconnectDeadlineAt = null
}) {
  assertStateVersion(lastAppliedVersion);

  return {
    connectionState,
    disconnectDetectedAt,
    lastAppliedVersion,
    lastResyncAt,
    matchId,
    playerId,
    reconnectDeadlineAt,
    markDisconnected(detectedAt) {
      const detectedTime = new Date(detectedAt);
      return createParticipantConnectionSession({
        connectionState: CONNECTION_STATES.RECONNECTING,
        disconnectDetectedAt: detectedTime.toISOString(),
        lastAppliedVersion,
        lastResyncAt,
        matchId,
        playerId,
        reconnectDeadlineAt: new Date(detectedTime.getTime() + RECONNECT_WINDOW_MS).toISOString()
      });
    },
    markReconnectSucceeded({ appliedVersion = lastAppliedVersion, reconnectedAt }) {
      assertStateVersion(appliedVersion);
      if (appliedVersion < lastAppliedVersion) {
        throw new Error('lastAppliedVersion must never decrease.');
      }

      return createParticipantConnectionSession({
        connectionState: CONNECTION_STATES.CONNECTED,
        disconnectDetectedAt: null,
        lastAppliedVersion: appliedVersion,
        lastResyncAt: reconnectedAt,
        matchId,
        playerId,
        reconnectDeadlineAt: null
      });
    },
    expireReconnectWindow() {
      return createParticipantConnectionSession({
        connectionState: CONNECTION_STATES.DISCONNECTED,
        disconnectDetectedAt,
        lastAppliedVersion,
        lastResyncAt,
        matchId,
        playerId,
        reconnectDeadlineAt
      });
    },
    withAppliedVersion(nextVersion) {
      assertStateVersion(nextVersion);
      if (nextVersion < lastAppliedVersion) {
        throw new Error('lastAppliedVersion must never decrease.');
      }

      return createParticipantConnectionSession({
        connectionState,
        disconnectDetectedAt,
        lastAppliedVersion: nextVersion,
        lastResyncAt,
        matchId,
        playerId,
        reconnectDeadlineAt
      });
    }
  };
}
