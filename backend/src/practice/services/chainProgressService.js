/* Purpose: Apply accepted practice submissions to the active chain and step counter. */

/**
 * Create the UC-30 chain-progression service.
 */
export function createChainProgressService() {
  return {
    /**
     * Advance one active practice attempt by one accepted player.
     * @param {{
     *   acceptedPlayerId: string,
     *   attempt: {
     *     chainPlayerIds: string[],
     *     currentPlayerId: string,
     *     stepCount: number
     *   }
     * }} options
     */
    applyAcceptedSubmission({ acceptedPlayerId, attempt }) {
      return {
        ...attempt,
        chainPlayerIds: [...attempt.chainPlayerIds, acceptedPlayerId],
        currentPlayerId: acceptedPlayerId,
        stepCount: attempt.stepCount + 1
      };
    }
  };
}
