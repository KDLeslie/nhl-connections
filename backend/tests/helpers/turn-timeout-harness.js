/* Purpose: Seed UC-10 timeout fixtures with deterministic clock and turn-timer controls for acceptance and integration tests. */
import { createFakeClock } from './test-app.js';
import { createTurnSubmissionHarness } from './turn-submission-harness.js';

/**
 * Create one timeout-focused validation harness.
 * @param {{
 *   clock?: ReturnType<typeof createFakeClock>,
 *   includeDisconnectedParticipant?: boolean,
 *   turnDurationMilliseconds?: number,
 *   useGuestSubmitter?: boolean
 * }} options
 */
export async function createTurnTimeoutHarness({
  clock = createFakeClock('2026-03-24T00:00:00.000Z'),
  includeDisconnectedParticipant = false,
  turnDurationMilliseconds = 1000,
  useGuestSubmitter = false
} = {}) {
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: () => clock.now()
    },
    includeDisconnectedParticipant,
    useGuestSubmitter
  });

  const timerState = harness.context.validation.services.timerService.setTimer({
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
