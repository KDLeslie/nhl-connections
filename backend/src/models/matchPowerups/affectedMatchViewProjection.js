/* Purpose: Normalize UC-15 affected-view projections so feedback wording and visible state changes remain aligned. */

/**
 * Create one affected match-view projection linked to an authoritative feedback outcome.
 * @param {{
 *   authoritativeStateVersion: number,
 *   availableActionsChanged: boolean,
 *   chainStateChanged: boolean,
 *   feedbackOutcomeId: string,
 *   historyChanged: boolean,
 *   timerStateChanged: boolean,
 *   turnStateChanged: boolean
 * }} input
 */
export function createAffectedMatchViewProjection(input) {
  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  const hasAnyChange =
    input.timerStateChanged === true ||
    input.turnStateChanged === true ||
    input.chainStateChanged === true ||
    input.availableActionsChanged === true ||
    input.historyChanged === true;

  if (!hasAnyChange) {
    throw new TypeError('At least one affected match-view flag must be true.');
  }

  return {
    authoritativeStateVersion: input.authoritativeStateVersion,
    availableActionsChanged: input.availableActionsChanged === true,
    chainStateChanged: input.chainStateChanged === true,
    feedbackOutcomeId: input.feedbackOutcomeId,
    historyChanged: input.historyChanged === true,
    timerStateChanged: input.timerStateChanged === true,
    turnStateChanged: input.turnStateChanged === true
  };
}
