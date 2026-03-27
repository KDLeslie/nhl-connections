/* Purpose: Validate UC-06 realtime turn-event payload contracts for accepted and rejected outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('accepted submissions publish validation, turn state, and turn advance realtime events', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-realtime-accepted'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.matchId
    );
    assert.deepEqual(
      events.map((event) => event.eventType),
      ['submission_validation_result', 'match.turn.state', 'match.turn.advance', 'chain.updated']
    );
    assert.equal(events[0].payload.validationStatus, 'accepted');
    assert.equal(typeof events[1].payload.currentParticipantId, 'string');
    assert.equal(typeof events[2].payload.paused, 'boolean');
    assert.equal(events[3].payload.matchId, harness.matchId);
  } finally {
    await harness.close();
  }
});

test('rejected submissions publish only submission_validation_result', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-realtime-rejected',
        submittedPlayerText: 'Invalid!'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.matchId
    );
    assert.equal(events.length, 1);
    assert.equal(events[0].eventType, 'submission_validation_result');
    assert.equal(events[0].payload.validationStatus, 'rejected');
  } finally {
    await harness.close();
  }
});
