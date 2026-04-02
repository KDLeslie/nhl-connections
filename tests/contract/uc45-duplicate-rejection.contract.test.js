/* Purpose: Verify the UC-45 duplicate rejection contract payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('duplicate submissions return a deterministic rejection payload', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-duplicate-contract',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.timerBehavior, 'running_unchanged');
    assert.equal(Array.isArray(response.body.errors), true);
    assert.equal(response.body.errors[0].reasonCategory, 'duplicate_submission');
    assert.equal(response.body.errors[0].reasonCode, 'duplicate_player');
    assert.match(response.body.errors[0].message, /duplicate/i);
    assert.match(response.body.errors[0].nextStep, /different player/i);
    assert.equal(response.body.errors[0].nextStepClass, 'choose_different_player');
    assert.equal(typeof response.body.errors[0].conflictResolutionPolicy, 'string');
    assert.equal(typeof response.body.errors[0].tieBreakApplied, 'boolean');
  } finally {
    await harness.close();
  }
});
