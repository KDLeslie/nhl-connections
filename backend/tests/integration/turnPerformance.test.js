/* Purpose: Verify UC-06 response-time expectations for SC-001 and SC-002 in deterministic integration tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('SC-001 valid submissions complete within 2 seconds in integration mode', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const startedAt = Date.now();
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-performance-valid'
      }),
      harness.submitterHeaders
    );
    const durationMilliseconds = Date.now() - startedAt;

    assert.equal(response.status, 202);
    assert.equal(durationMilliseconds < 2000, true);
  } finally {
    await harness.close();
  }
});

test('SC-002 invalid submissions return rejection reason within 1 second', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const startedAt = Date.now();
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-performance-invalid',
        submittedPlayerText: 'Invalid!'
      }),
      harness.submitterHeaders
    );
    const durationMilliseconds = Date.now() - startedAt;

    assert.equal(response.status, 422);
    assert.equal(response.body.errors[0].reasonCode, 'invalid_submitted_player_text');
    assert.equal(durationMilliseconds < 1000, true);
  } finally {
    await harness.close();
  }
});
