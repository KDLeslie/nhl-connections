/* Purpose: Normalize participant-scoped UC-13 in-match powerup activation requests into validated runtime records. */

/**
 * Create one authoritative in-match powerup activation request record.
 * @param {{
 *   activationRequestId: string,
 *   matchId: string,
 *   participantId: string,
 *   powerupId: string,
 *   requestedTarget?: Record<string, unknown> | null,
 *   requestSource?: 'live_match_ui' | 'reconnect_retry',
 *   requiresGraphValidation?: boolean,
 *   submittedAtServer: string
 * }} input
 */
export function createMatchPowerupActivationRequest(input) {
  if (typeof input.activationRequestId !== 'string' || input.activationRequestId.trim().length === 0) {
    throw new TypeError('activationRequestId must be a non-empty string.');
  }

  if (typeof input.matchId !== 'string' || input.matchId.trim().length === 0) {
    throw new TypeError('matchId must be a non-empty string.');
  }

  if (typeof input.participantId !== 'string' || input.participantId.trim().length === 0) {
    throw new TypeError('participantId must be a non-empty string.');
  }

  if (typeof input.powerupId !== 'string' || input.powerupId.trim().length === 0) {
    throw new TypeError('powerupId must be a non-empty string.');
  }

  if (typeof input.submittedAtServer !== 'string' || Number.isNaN(Date.parse(input.submittedAtServer))) {
    throw new TypeError('submittedAtServer must be an ISO-8601 timestamp string.');
  }

  return {
    activationRequestId: input.activationRequestId,
    matchId: input.matchId,
    participantId: input.participantId,
    powerupId: input.powerupId,
    requestedTarget: input.requestedTarget ? structuredClone(input.requestedTarget) : null,
    requestSource: input.requestSource ?? 'live_match_ui',
    requiresGraphValidation: input.requiresGraphValidation === true,
    submittedAtServer: input.submittedAtServer
  };
}
