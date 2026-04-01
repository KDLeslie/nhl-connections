/* Purpose: Verify UC-32 invalid teammate submissions return unchanged-progress feedback. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 invalid teammate submissions preserve progress and provide corrective guidance', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const response = await postSinglePlayerPracticeSubmission(
      harness.app,
      started.body.practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.ownerHeaders
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.submissionOutcome, 'rejected_not_teammate');
    assert.equal(response.body.reasonCategory, 'not_teammate');
    assert.equal(response.body.progressUnchanged, true);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.nextStep, 'submit_valid_teammate');
    assert.match(response.body.message, /not a valid teammate/i);
  } finally {
    await harness.close();
  }
});
