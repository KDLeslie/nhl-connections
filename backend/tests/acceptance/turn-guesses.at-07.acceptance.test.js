/* Purpose: Execute AT-07 acceptance scenarios for UC-07 unlimited guesses within an active turn timer. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('AT-07-01 allows multiple invalid guesses without elimination', async () => {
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
    const second = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Bedard'
      },
      harness.submitterHeaders
    );
    const third = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Invalid Name'
      },
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(first.body.status, 'rejected');
    assert.equal(second.body.status, 'rejected');
    assert.equal(third.body.status, 'rejected');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(after.activeTurnParticipantId, before.activeTurnParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-07-02 accepts valid guess before timer expiry and advances turn', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );
    const accepted = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
    assert.equal(after.turnId, 'turn-2');
    assert.equal(after.activeTurnParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-07-03 shows validating indicator during slow validation while timer keeps running', async () => {
  const harness = await createTurnGuessesHarness({
    turnGuessValidationDelayMilliseconds: 650
  });

  try {
    await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );

    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(harness.matchId);
    const pending = events.find((event) => event.eventType === 'match.turn.validation.pending');
    const timerTick = events.find((event) => event.eventType === 'match.turn.timer.tick');

    assert.equal(Boolean(pending), true);
    assert.equal(Boolean(timerTick), true);
    assert.equal(typeof timerTick.payload.remainingMs, 'number');
  } finally {
    await harness.close();
  }
});

test('AT-07-04 applies rate limiting on rapid submissions and recovers after cooldown', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    for (let attemptIndex = 0; attemptIndex < 5; attemptIndex += 1) {
      await postTurnGuess(
        harness.app,
        harness.matchId,
        harness.turnId,
        {
          inputText: `Spam-${attemptIndex}`
        },
        harness.submitterHeaders
      );
    }

    const blocked = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Spam-blocked'
      },
      harness.submitterHeaders
    );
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

    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.status, 'rate_limited');
    assert.equal(recovered.status, 200);
  } finally {
    await harness.close();
  }
});

test('AT-07-05 uses compact warning for repeated identical invalid submissions', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    const first = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );
    const second = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      harness.submitterHeaders
    );

    assert.equal(first.body.warningType, null);
    assert.equal(second.body.warningType, 'repeat_invalid_guess');
  } finally {
    await harness.close();
  }
});

test('AT-07-06 resolves near-expiry submissions by server timestamp ordering', async () => {
  const acceptedHarness = await createTurnGuessesHarness();

  try {
    acceptedHarness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 1000,
      matchId: acceptedHarness.matchId,
      startedAt: acceptedHarness.clock.now().toISOString(),
      turnId: acceptedHarness.turnId
    });
    acceptedHarness.clock.advanceByMilliseconds(900);
    const accepted = await postTurnGuess(
      acceptedHarness.app,
      acceptedHarness.matchId,
      acceptedHarness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      acceptedHarness.submitterHeaders
    );

    assert.equal(accepted.body.status, 'accepted');
  } finally {
    await acceptedHarness.close();
  }

  const rejectedHarness = await createTurnGuessesHarness();

  try {
    rejectedHarness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 1000,
      matchId: rejectedHarness.matchId,
      startedAt: rejectedHarness.clock.now().toISOString(),
      turnId: rejectedHarness.turnId
    });
    rejectedHarness.clock.advanceByMilliseconds(1000);
    const rejected = await postTurnGuess(
      rejectedHarness.app,
      rejectedHarness.matchId,
      rejectedHarness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      rejectedHarness.submitterHeaders
    );

    assert.equal(rejected.body.status, 'rejected');
  } finally {
    await rejectedHarness.close();
  }
});
