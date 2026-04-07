/* Purpose: Evaluate UC-13 powerup availability and timing windows against authoritative in-match runtime state. */
import { createInMatchPowerupAvailability } from '../../models/matchPowerups/inMatchPowerupAvailability.js';
import { createPowerupTimingWindow } from '../../models/matchPowerups/powerupTimingWindow.js';

/**
 * Create the UC-13 availability and timing evaluator.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createMatchPowerupAvailabilityService({ clock }) {
  function resolveCustomTimingWindowOpen({ matchSnapshot, participantId, powerup }) {
    const opponentTurnWindowOpen =
      participantId !== matchSnapshot.currentTurnOwnerParticipantId &&
      matchSnapshot.turnTimerRemainingMs > 0;

    if (powerup.powerupId === 'block' || powerup.powerupId === 'speed_up') {
      return opponentTurnWindowOpen;
    }

    return powerup.customTimingWindowOpen === true;
  }

  function evaluateTimingWindow({ matchSnapshot, participantId, powerup }) {
    const timingWindowType = powerup.timingWindowType ?? 'default_active_turn';
    const defaultWindowOpen =
      participantId === matchSnapshot.currentTurnOwnerParticipantId &&
      matchSnapshot.turnTimerRemainingMs > 0;
    const customWindowOpen = resolveCustomTimingWindowOpen({
      matchSnapshot,
      participantId,
      powerup
    });

    const windowOpen =
      timingWindowType === 'custom_powerup_window'
        ? customWindowOpen
        : defaultWindowOpen;

    return createPowerupTimingWindow({
      evaluatedAt: clock.now().toISOString(),
      matchId: matchSnapshot.matchId,
      participantId,
      powerupId: powerup.powerupId,
      timerRemainingMs: matchSnapshot.turnTimerRemainingMs,
      turnOwnerParticipantId: matchSnapshot.currentTurnOwnerParticipantId,
      windowOpen,
      windowType: timingWindowType
    });
  }

  return {
    evaluateAvailability({ matchSnapshot, participantId, powerup }) {
      const timingWindow = evaluateTimingWindow({
        matchSnapshot,
        participantId,
        powerup
      });

      let availabilityState = 'usable';
      if (!matchSnapshot.matchStateAllowsPowerups) {
        availabilityState = 'match_state_blocked';
      } else if (powerup.remainingUses <= 0) {
        availabilityState = 'no_uses_remaining';
      } else if (!timingWindow.windowOpen) {
        availabilityState = 'timing_blocked';
      }

      return {
        availability: createInMatchPowerupAvailability({
          availabilityState,
          defaultTimingWindowApplies: timingWindow.windowType === 'default_active_turn',
          lastEvaluatedAt: clock.now().toISOString(),
          matchId: matchSnapshot.matchId,
          participantId,
          powerupId: powerup.powerupId,
          remainingUses: powerup.remainingUses,
          requiresGraphValidation: powerup.requiresGraphValidation === true,
          requiresTarget: powerup.requiresTarget === true,
          timingWindowType: timingWindow.windowType
        }),
        timingWindow
      };
    }
  };
}
