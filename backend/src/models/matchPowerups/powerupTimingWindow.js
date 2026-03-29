/* Purpose: Provide normalized UC-13 timing-window evaluations used by availability and rejection semantics. */

/**
 * Create one timing-window evaluation record.
 * @param {{
 *   evaluatedAt: string,
 *   matchId: string,
 *   participantId: string,
 *   powerupId: string,
 *   timerRemainingMs: number,
 *   turnOwnerParticipantId: string,
 *   windowOpen: boolean,
 *   windowType: 'custom_powerup_window' | 'default_active_turn'
 * }} input
 */
export function createPowerupTimingWindow(input) {
  if (!Number.isInteger(input.timerRemainingMs) || input.timerRemainingMs < 0) {
    throw new TypeError('timerRemainingMs must be a non-negative integer.');
  }

  return {
    evaluatedAt: input.evaluatedAt,
    matchId: input.matchId,
    participantId: input.participantId,
    powerupId: input.powerupId,
    timerRemainingMs: input.timerRemainingMs,
    turnOwnerParticipantId: input.turnOwnerParticipantId,
    windowOpen: input.windowOpen === true,
    windowType: input.windowType
  };
}
