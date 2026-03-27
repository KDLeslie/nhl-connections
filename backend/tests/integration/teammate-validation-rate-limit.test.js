/* Purpose: Verify UC-11 rate limiting applies per participant per match and records suspicious activity. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';
import { createFakeClock } from '../helpers/test-app.js';

test('submission rate limiting enforces cooldown and logs a suspicious activity event', async () => {
  const clock = createFakeClock('2026-03-25T12:00:00.000Z');
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: clock.now
    }
  });

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await postMatchSubmission(
        harness.app,
        harness.matchId,
        createTurnSubmissionPayload({
          submissionId: `uc11-rate-limit-${attempt}`,
          submittedPlayerText: 'Matt Savoie'
        }),
        harness.submitterHeaders
      );
      assert.equal(response.status, 409);
      clock.advanceByMilliseconds(1000);
    }

    const blocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-rate-limit-blocked',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.validationStatus, 'rate_limited');
    assert.equal(blocked.body.retryAfterSeconds > 0, true);
    assert.equal(
      harness.context.validation.observability.turnSubmissionLogger
        .listEvents()
        .some((event) => event.eventType === 'turn_submission_rate_limited'),
      true
    );

    clock.advanceByMilliseconds(16_000);

    const recovered = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-rate-limit-recovered',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(recovered.status, 409);
    assert.equal(recovered.body.validationStatus, 'rejected_no_evidence');
  } finally {
    await harness.close();
  }
});

test('submission rate limiting resets on the next turn for the same participant', async () => {
  const clock = createFakeClock('2026-03-25T12:00:00.000Z');
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: clock.now
    }
  });

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await postMatchSubmission(
        harness.app,
        harness.matchId,
        createTurnSubmissionPayload({
          submissionId: `uc11-next-turn-rate-limit-${attempt}`,
          submittedPlayerText: 'Matt Savoie',
          turnId: 'turn-1'
        }),
        harness.submitterHeaders
      );
      assert.equal(response.status, 409);
      clock.advanceByMilliseconds(1000);
    }

    const blocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-next-turn-rate-limit-blocked',
        submittedPlayerText: 'Matt Savoie',
        turnId: 'turn-1'
      }),
      harness.submitterHeaders
    );
    assert.equal(blocked.status, 429);

    const existingMatch = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    harness.context.validation.services.matchRuntimeService.createMatch({
      activeTurnParticipantId: harness.submitterParticipantId,
      currentPlayerId: '8478402',
      matchId: harness.matchId,
      participants: existingMatch.participants,
      turnId: 'turn-2'
    });

    const nextTurnResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-next-turn-rate-limit-reset',
        submittedPlayerText: 'Matt Savoie',
        turnId: 'turn-2'
      }),
      harness.submitterHeaders
    );

    assert.equal(nextTurnResponse.status, 409);
    assert.equal(nextTurnResponse.body.validationStatus, 'rejected_no_evidence');
  } finally {
    await harness.close();
  }
});
