/* Purpose: Seed UC-07 turn-guess fixtures and expose reusable turn/timer controls for tests. */
import {
  createTurnSubmissionHarness
} from './turn-submission-harness.js';
import { createFakeClock } from './test-app.js';

/**
 * Create one reusable UC-07 harness from the shared submission fixture stack.
 * @param {{
 *   clock?: ReturnType<typeof createFakeClock>,
 *   turnDurationMilliseconds?: number,
 *   turnGuessValidationDelayMilliseconds?: number,
 *   useGuestSubmitter?: boolean
 * }} options
 */
export async function createTurnGuessesHarness({
  clock = createFakeClock('2026-03-20T18:00:00.000Z'),
  turnDurationMilliseconds = 30000,
  turnGuessValidationDelayMilliseconds,
  useGuestSubmitter = false
} = {}) {
  const testControls = {};
  if (turnGuessValidationDelayMilliseconds !== undefined) {
    testControls.turnGuessValidationDelayMilliseconds = turnGuessValidationDelayMilliseconds;
  }

  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: () => clock.now(),
      testControls
    },
    useGuestSubmitter
  });
  const timerState = harness.context.validation.services.turnTimerService.setTurnTimer({
    durationMilliseconds: turnDurationMilliseconds,
    matchId: harness.matchId,
    startedAt: clock.now().toISOString(),
    turnId: 'turn-1'
  });

  return {
    ...harness,
    clock,
    timerState,
    turnId: 'turn-1'
  };
}
