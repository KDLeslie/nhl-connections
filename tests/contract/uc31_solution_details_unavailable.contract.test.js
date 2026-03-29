/* Purpose: Verify UC-31 unavailable step details remain hidden until a valid completion exists. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../../backend/tests/helpers/http.js';
import {
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from '../integration/uc31/helpers/solutionDetailsFixtures.js';

test('active, invalid, and missing practice attempts do not expose solution step counts', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const startResponse = await startSolutionDetailsPractice(harness);
    const practiceAttemptId = startResponse.body.practiceAttemptId;
    const beforeState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const invalidResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Unknown Player'
      },
      harness.primaryHeaders
    );
    const afterInvalidState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const missingState = await readSolutionDetailsEquivalent(harness, 'practice-missing');

    assert.equal(startResponse.status, 201);
    assert.equal(beforeState.status, 200);
    assert.equal(beforeState.body.status, 'active');
    assert.equal(beforeState.body.completionResult, null);
    assert.equal(beforeState.body.stepCount, 0);
    assert.equal(invalidResponse.status, 400);
    assert.deepEqual(afterInvalidState.body, beforeState.body);
    assert.equal(missingState.status, 404);
    assert.equal(missingState.body.errorCode, 'practice_attempt_not_found');
  } finally {
    await harness.close();
  }
});
