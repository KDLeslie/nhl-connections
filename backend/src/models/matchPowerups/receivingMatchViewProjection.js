/* Purpose: Normalize UC-16 receiving-view projections so live notices and visible authoritative state stay aligned. */

/**
 * Create one receiving-view projection linked to an opponent usage outcome.
 * @param {{
 *   availableActionsChanged: boolean,
 *   chainStateChanged: boolean,
 *   projectedStateVersion: number,
 *   timerStateChanged: boolean,
 *   turnStateChanged: boolean,
 *   usageOutcomeId: string
 * }} input
 */
export function createReceivingMatchViewProjection(input) {
  if (!Number.isInteger(input.projectedStateVersion) || input.projectedStateVersion < 0) {
    throw new TypeError('projectedStateVersion must be a non-negative integer.');
  }

  const hasAnyChange =
    input.timerStateChanged === true ||
    input.turnStateChanged === true ||
    input.chainStateChanged === true ||
    input.availableActionsChanged === true;

  if (!hasAnyChange) {
    throw new TypeError('At least one receiving-view change flag must be true.');
  }

  return {
    availableActionsChanged: input.availableActionsChanged === true,
    chainStateChanged: input.chainStateChanged === true,
    projectedStateVersion: input.projectedStateVersion,
    timerStateChanged: input.timerStateChanged === true,
    turnStateChanged: input.turnStateChanged === true,
    usageOutcomeId: input.usageOutcomeId
  };
}
