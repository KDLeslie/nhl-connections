/* Purpose: Validate UC-07 realtime event contract payloads for pending/rejected/accepted/rate-limited outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('turn guess realtime events include accepted, rejected, pending, rate-limited, and timer tick payloads', async () => {
  const acceptedHarness = await createTurnGuessesHarness();

  try {
    await postTurnGuess(
      acceptedHarness.app,
      acceptedHarness.matchId,
      acceptedHarness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      acceptedHarness.submitterHeaders
    );

    const acceptedEvents = acceptedHarness.context.validation.realtime.turnChannel.listPublishedEvents(
      acceptedHarness.matchId
    );
    const acceptedEvent = acceptedEvents.find((event) => event.eventType === 'match.turn.guess.accepted');
    const timerTickEvent = acceptedEvents.find((event) => event.eventType === 'match.turn.timer.tick');

    assert.equal(typeof acceptedEvent?.payload?.attemptId, 'string');
    assert.equal(typeof acceptedEvent?.payload?.nextPlayerId, 'string');
    assert.equal(typeof acceptedEvent?.payload?.serverTimestamp, 'string');
    assert.equal(typeof timerTickEvent?.payload?.remainingMs, 'number');
  } finally {
    await acceptedHarness.close();
  }

  const pendingHarness = await createTurnGuessesHarness({
    turnGuessValidationDelayMilliseconds: 650
  });

  try {
    await postTurnGuess(
      pendingHarness.app,
      pendingHarness.matchId,
      pendingHarness.turnId,
      {
        inputText: 'Matt Savoie'
      },
      pendingHarness.submitterHeaders
    );

    const pendingEvents = pendingHarness.context.validation.realtime.turnChannel.listPublishedEvents(
      pendingHarness.matchId
    );
    const pendingEvent = pendingEvents.find((event) => event.eventType === 'match.turn.validation.pending');
    const rejectedEvent = pendingEvents.find((event) => event.eventType === 'match.turn.guess.rejected');

    assert.equal(typeof pendingEvent?.payload?.attemptId, 'string');
    assert.equal(typeof pendingEvent?.payload?.serverTimestamp, 'string');
    assert.equal(typeof rejectedEvent?.payload?.reason, 'string');
    assert.equal(['full_screen', 'compact'].includes(rejectedEvent?.payload?.displayMode), true);
  } finally {
    await pendingHarness.close();
  }

  const rateLimitHarness = await createTurnGuessesHarness();

  try {
    for (let guessIndex = 0; guessIndex < 6; guessIndex += 1) {
      await postTurnGuess(
        rateLimitHarness.app,
        rateLimitHarness.matchId,
        rateLimitHarness.turnId,
        {
          inputText: `Guess-${guessIndex}`
        },
        rateLimitHarness.submitterHeaders
      );
    }

    const rateLimitedEvent = rateLimitHarness.context.validation.realtime.turnChannel
      .listPublishedEvents(rateLimitHarness.matchId)
      .find((event) => event.eventType === 'match.turn.rate_limited');

    assert.equal(typeof rateLimitedEvent?.payload?.cooldownUntil, 'string');
    assert.equal(typeof rateLimitedEvent?.payload?.message, 'string');
    assert.equal(typeof rateLimitedEvent?.payload?.playerId, 'string');
  } finally {
    await rateLimitHarness.close();
  }
});
