/* Purpose: Verify UC-10 near-deadline boundary handling accepts before expiry and applies timeout after expiry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('submission received before authoritative expiry is accepted with no timeout result', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(900);

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'timeout-boundary-before-expiry',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    const timeoutEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'timeout.resolved');

    assert.equal(accepted.status, 202);
    assert.equal(timeoutEvent, undefined);
  } finally {
    await harness.close();
  }
});

test('submission received after authoritative expiry is rejected and timeout is applied exactly once', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1100);

    const first = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'timeout-boundary-after-expiry',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );
    const replay = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'timeout-boundary-after-expiry-replay',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    const updatedMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const timeoutEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'timeout.resolved');

    assert.equal(first.status, 409);
    assert.equal(first.body.validationStatus, 'timeout');
    assert.equal(first.body.timeoutResult.reason, 'timeout');
    assert.equal(replay.status, 409);
    assert.equal(replay.body.timeoutResult.reason, 'timeout');
    assert.equal(updatedMatch.eliminatedParticipantIds.includes(harness.submitterParticipantId), true);
    assert.equal(timeoutEvents.length, 1);
    assert.equal(timeoutEvents[0].payload.participantId, harness.submitterParticipantId);
  } finally {
    await harness.close();
  }
});
