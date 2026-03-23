/* Purpose: Verify UC-07 publishes a validating indicator event after threshold while timer state remains active. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('slow validation publishes pending indicator before final rejection outcome', async () => {
  const harness = await createTurnGuessesHarness({
    turnGuessValidationDelayMilliseconds: 650
  });

  try {
    const response = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );

    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(harness.matchId);
    const pendingIndex = events.findIndex((event) => event.eventType === 'match.turn.validation.pending');
    const rejectedIndex = events.findIndex((event) => event.eventType === 'match.turn.guess.rejected');

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'rejected');
    assert.equal(pendingIndex !== -1, true);
    assert.equal(rejectedIndex !== -1, true);
    assert.equal(pendingIndex < rejectedIndex, true);
  } finally {
    await harness.close();
  }
});
