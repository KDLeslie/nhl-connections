/* Purpose: Verify UC-11 replayed submissions return the original outcome without extra commits or broadcasts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('replaying the same submission id returns the original response and does not broadcast twice', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-idempotent'
      }),
      harness.submitterHeaders
    );
    const replay = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-idempotent'
      }),
      harness.submitterHeaders
    );
    const validationEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'submission_validation_result');

    assert.deepEqual(replay, accepted);
    assert.equal(validationEvents.length, 1);
  } finally {
    await harness.close();
  }
});
