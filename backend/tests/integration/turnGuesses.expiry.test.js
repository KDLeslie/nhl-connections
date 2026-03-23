/* Purpose: Verify UC-07 near-expiry ordering uses server timestamp to accept before expiry and reject at/after boundary. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('submission before expiry boundary is accepted', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    harness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 1000,
      matchId: harness.matchId,
      startedAt: harness.clock.now().toISOString(),
      turnId: harness.turnId
    });
    harness.clock.advanceByMilliseconds(900);

    const accepted = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
  } finally {
    await harness.close();
  }
});

test('submission at expiry boundary is rejected deterministically', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    harness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 1000,
      matchId: harness.matchId,
      startedAt: harness.clock.now().toISOString(),
      turnId: harness.turnId
    });
    harness.clock.advanceByMilliseconds(1000);

    const rejected = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      harness.submitterHeaders
    );

    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.status, 'rejected');
    assert.match(rejected.body.reason, /timer expired/i);
  } finally {
    await harness.close();
  }
});
