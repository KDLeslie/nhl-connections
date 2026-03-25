/* Purpose: Verify the UC-11 realtime validation-event contract for accepted and rate-limited outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';
import { createFakeClock } from '../helpers/test-app.js';

test('validation events contract publishes accepted result with evidence summary exactly once', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-events-accepted'
      }),
      harness.submitterHeaders
    );

    const validationEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'submission_validation_result');

    assert.equal(validationEvents.length, 1);
    assert.equal(validationEvents[0].payload.validationStatus, 'accepted');
    assert.equal(typeof validationEvents[0].payload.evidenceSummary.teamDisplayName, 'string');
  } finally {
    await harness.close();
  }
});

test('validation events contract publishes rate-limited payload with retry metadata', async () => {
  const clock = createFakeClock('2026-03-25T12:00:00.000Z');
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: clock.now
    }
  });

  try {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await postMatchSubmission(
        harness.app,
        harness.matchId,
        createTurnSubmissionPayload({
          submissionId: `uc11-events-rate-limit-${attempt}`,
          submittedPlayerText: 'Matt Savoie'
        }),
        harness.submitterHeaders
      );
      clock.advanceByMilliseconds(1000);
    }

    const rateLimitedEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'submission_validation_result')
      .at(-1);

    assert.equal(rateLimitedEvent?.payload.validationStatus, 'rate_limited');
    assert.equal(rateLimitedEvent?.payload.rateLimit.limit, 5);
    assert.equal(typeof rateLimitedEvent?.payload.retryAfterSeconds, 'number');
  } finally {
    await harness.close();
  }
});
