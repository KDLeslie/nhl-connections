/* Purpose: Verify UC-07 invalid guesses keep the turn active while timer state continues and compact warnings can appear. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('multiple invalid guesses keep player on turn and expose compact repeated-warning behavior', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const first = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );
    harness.clock.advanceByMilliseconds(500);
    const second = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    const timerTicks = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'match.turn.timer.tick');

    assert.equal(first.status, 200);
    assert.equal(first.body.status, 'rejected');
    assert.equal(first.body.warningType, null);
    assert.equal(second.status, 200);
    assert.equal(second.body.status, 'rejected');
    assert.equal(second.body.warningType, 'repeat_invalid_guess');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(after.activeTurnParticipantId, before.activeTurnParticipantId);
    assert.equal(timerTicks.length >= 2, true);
    assert.equal(timerTicks[1].payload.remainingMs <= timerTicks[0].payload.remainingMs, true);
  } finally {
    await harness.close();
  }
});
