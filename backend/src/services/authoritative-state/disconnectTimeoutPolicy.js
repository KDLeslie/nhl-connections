/* Purpose: Resolve deterministic UC-43 disconnect timeout outcomes for disconnected participants. */

/**
 * Create the disconnect timeout policy.
 * @param {{
 *   clock: { now: () => Date }
 * }} options
 */
export function createDisconnectTimeoutPolicy({
  clock
}) {
  return {
    resolve({ matchId, participantId, withinTimeoutWindow = true }) {
      return {
        matchId,
        outcome: withinTimeoutWindow ? 'awaiting_reconnect' : 'player_timeout_forfeit',
        participantId,
        resolvedAt: clock.now().toISOString(),
        stateProgressed: !withinTimeoutWindow
      };
    }
  };
}

