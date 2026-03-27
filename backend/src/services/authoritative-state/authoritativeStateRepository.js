/* Purpose: Read and persist authoritative match state through the existing realtime match service. */

/**
 * Create the authoritative-state repository.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createAuthoritativeStateRepository({
  realtimeMatchService
}) {
  return {
    getMatch(matchId) {
      return realtimeMatchService.getMatch(matchId);
    }
  };
}

