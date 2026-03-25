/* Purpose: Return spectator-chain snapshots without exposing match-mutating controls. */

/**
 * Create the spectator-chain HTTP controller.
 * @param {{
 *   spectatorChainSnapshotService: ReturnType<import('../services/spectatorChainSnapshot.js').createSpectatorChainSnapshotService>
 * }} options
 */
export function createSpectatorChainHttpController({
  spectatorChainSnapshotService
}) {
  return {
    get(request, response, next) {
      try {
        const snapshot = spectatorChainSnapshotService.getSnapshot({
          matchId: request.params.matchId
        });
        response.status(200).json(snapshot);
      } catch (error) {
        next(error);
      }
    }
  };
}

