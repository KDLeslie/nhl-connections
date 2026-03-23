/* Purpose: Validate UC-07 POST /matches/{matchId}/turns/{turnId}/guesses contract fields and statuses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('guess endpoint returns accepted/rejected payloads with required contract fields', async () => {
  const acceptedHarness = await createTurnGuessesHarness();

  try {
    const accepted = await postTurnGuess(
      acceptedHarness.app,
      acceptedHarness.matchId,
      acceptedHarness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      acceptedHarness.submitterHeaders
    );

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
    assert.equal(typeof accepted.body.serverTimestamp, 'string');
    assert.equal(accepted.body.reason, null);
  } finally {
    await acceptedHarness.close();
  }

  const rejectedHarness = await createTurnGuessesHarness();

  try {
    const rejected = await postTurnGuess(
      rejectedHarness.app,
      rejectedHarness.matchId,
      rejectedHarness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      rejectedHarness.submitterHeaders
    );
    const repeated = await postTurnGuess(
      rejectedHarness.app,
      rejectedHarness.matchId,
      rejectedHarness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      rejectedHarness.submitterHeaders
    );

    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.status, 'rejected');
    assert.equal(typeof rejected.body.reason, 'string');
    assert.equal(typeof rejected.body.serverTimestamp, 'string');
    assert.equal(rejected.body.warningType, null);

    assert.equal(repeated.status, 200);
    assert.equal(repeated.body.status, 'rejected');
    assert.equal(repeated.body.warningType, 'repeat_invalid_guess');
  } finally {
    await rejectedHarness.close();
  }
});

test('guess endpoint returns 429 rate-limit payload with cooldown metadata', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    for (let attemptIndex = 0; attemptIndex < 5; attemptIndex += 1) {
      const response = await postTurnGuess(
        harness.app,
        harness.matchId,
        harness.turnId,
        {
          inputText: `Invalid-${attemptIndex}`
        },
        harness.submitterHeaders
      );
      assert.equal(response.status, 200);
    }

    const rateLimited = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Invalid-rate-limit'
      },
      harness.submitterHeaders
    );

    assert.equal(rateLimited.status, 429);
    assert.equal(rateLimited.body.status, 'rate_limited');
    assert.equal(typeof rateLimited.body.cooldownUntil, 'string');
    assert.equal(typeof rateLimited.body.message, 'string');
    assert.equal(typeof rateLimited.body.serverTimestamp, 'string');
  } finally {
    await harness.close();
  }
});

test('guess endpoint enforces inputText requirement', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    const invalid = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {},
      harness.submitterHeaders
    );

    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.errorCode, 'invalid_turn_guess_input');
  } finally {
    await harness.close();
  }
});
