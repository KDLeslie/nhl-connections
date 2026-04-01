/* Purpose: Verify UC-32 unrecognized player submissions return the documented invalid-player contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 unrecognized player submissions return recognition guidance without mutating progress', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const response = await postSinglePlayerPracticeSubmission(
      harness.app,
      started.body.practiceAttemptId,
      {
        submittedPlayerText: 'No Such Player'
      },
      harness.ownerHeaders
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.submissionOutcome, 'rejected_invalid_player');
    assert.equal(response.body.reasonCategory, 'invalid_player');
    assert.equal(response.body.progressUnchanged, true);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.nextStep, 'submit_recognized_player');
    assert.match(response.body.message, /recognized/i);
  } finally {
    await harness.close();
  }
});
