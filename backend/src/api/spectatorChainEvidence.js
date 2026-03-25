/* Purpose: Return on-demand evidence details for one spectator-chain entry. */

/**
 * Create the spectator-chain evidence controller.
 * @param {{
 *   spectatorChainSnapshotService: ReturnType<import('../services/spectatorChainSnapshot.js').createSpectatorChainSnapshotService>
 * }} options
 */
export function createSpectatorChainEvidenceController({
  spectatorChainSnapshotService
}) {
  return {
    get(request, response, next) {
      try {
        const entryIndex = Number.parseInt(request.params.entryIndex, 10);
        const evidence = spectatorChainSnapshotService.getEvidence({
          entryIndex,
          matchId: request.params.matchId
        });
        response.status(200).json(evidence);
      } catch (error) {
        next(error);
      }
    }
  };
}

