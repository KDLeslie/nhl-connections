/* Purpose: Represent realtime participant connection and timer-loss state for UC-40. */

export const PARTICIPANT_CONNECTION_STATE = Object.freeze({
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  REJOINING: 'rejoining',
  UNSYNCHRONIZED: 'unsynchronized',
  UNRESPONSIVE: 'unresponsive'
});

/**
 * Create one participant connection-state record.
 * @param {{
 *   canRejoin?: boolean,
 *   connectionState: 'connected' | 'disconnected' | 'rejoining' | 'unsynchronized' | 'unresponsive',
 *   lastSeenAt?: string | null,
 *   matchId: string,
 *   participantId: string,
 *   timerLossApplied?: boolean,
 *   unsynchronizedAt?: string | null
 * }} input
 */
export function createParticipantConnectionState(input) {
  return {
    canRejoin: input.canRejoin ?? true,
    connectionState: input.connectionState,
    lastSeenAt: input.lastSeenAt ?? null,
    matchId: input.matchId,
    participantId: input.participantId,
    timerLossApplied: input.timerLossApplied ?? false,
    unsynchronizedAt: input.unsynchronizedAt ?? null
  };
}
