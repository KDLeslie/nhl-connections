/* Purpose: Verify UC-07 rapid-submission rate limiting and cooldown recovery while turn timer remains active. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('rate limit blocks after threshold and allows guesses again after cooldown expires', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    for (let guessIndex = 0; guessIndex < 5; guessIndex += 1) {
      const response = await postTurnGuess(
        harness.app,
        harness.matchId,
        harness.turnId,
        {
          inputText: `Spam-${guessIndex}`
        },
        harness.submitterHeaders
      );
      assert.equal(response.status, 200);
    }

    const blocked = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Spam-5'
      },
      harness.submitterHeaders
    );
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.status, 'rate_limited');

    harness.clock.advanceByMilliseconds(2100);

    const recovered = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Spam-recovered'
      },
      harness.submitterHeaders
    );

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.status, 'rejected');

    const rateLimitedEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'match.turn.rate_limited');
    assert.equal(rateLimitedEvents.length >= 1, true);
  } finally {
    await harness.close();
  }
});
