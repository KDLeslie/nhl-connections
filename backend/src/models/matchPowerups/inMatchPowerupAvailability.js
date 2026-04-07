/* Purpose: Define validated UC-13 participant powerup availability snapshots for list and activation checks. */

const VALID_AVAILABILITY_STATES = new Set([
  'match_state_blocked',
  'no_uses_remaining',
  'timing_blocked',
  'usable'
]);

/**
 * Create one in-match powerup availability snapshot.
 * @param {{
 *   availabilityState: 'match_state_blocked' | 'no_uses_remaining' | 'timing_blocked' | 'usable',
 *   defaultTimingWindowApplies: boolean,
 *   lastEvaluatedAt: string,
 *   matchId: string,
 *   participantId: string,
 *   powerupId: string,
 *   remainingUses: number,
 *   requiresGraphValidation: boolean,
 *   requiresTarget: boolean,
 *   timingWindowType: 'custom_powerup_window' | 'default_active_turn'
 * }} input
 */
export function createInMatchPowerupAvailability(input) {
  if (!VALID_AVAILABILITY_STATES.has(input.availabilityState)) {
    throw new TypeError('availabilityState must be one of the UC-13 contract availability states.');
  }

  if (!Number.isInteger(input.remainingUses) || input.remainingUses < 0) {
    throw new TypeError('remainingUses must be a non-negative integer.');
  }

  return {
    availabilityState: input.availabilityState,
    defaultTimingWindowApplies: input.defaultTimingWindowApplies === true,
    lastEvaluatedAt: input.lastEvaluatedAt,
    matchId: input.matchId,
    participantId: input.participantId,
    powerupId: input.powerupId,
    remainingUses: input.remainingUses,
    requiresGraphValidation: input.requiresGraphValidation === true,
    requiresTarget: input.requiresTarget === true,
    timingWindowType: input.timingWindowType
  };
}
