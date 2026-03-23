/* Purpose: Normalize participant connection and role data for UC-08 turn-indicator rendering rules. */

/**
 * Create one participant-presence projection.
 * @param {{
 *   connectionStatus: 'connected' | 'disconnected',
 *   lastSeenAt?: string | null,
 *   participantId: string,
 *   role: string
 * }} input
 */
export function createParticipantPresence(input) {
  return {
    connectionStatus: input.connectionStatus,
    lastSeenAt: input.lastSeenAt ?? null,
    participantId: input.participantId,
    role: input.role
  };
}
