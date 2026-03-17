/* Purpose: Represent one server-assigned player slot in a joined match session. */

/**
 * Create a normalized player-slot record.
 * @param {{
 *   assignedAt: string,
 *   matchId: string,
 *   participantId: string,
 *   slotId: string
 * }} options
 */
export function createPlayerSlot({
  assignedAt,
  matchId,
  participantId,
  slotId
}) {
  return {
    assignedAt,
    matchId,
    participantId,
    slotId
  };
}
