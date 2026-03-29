/* Purpose: Verify repeated UC-31 reads preserve the same completed step count through the current practice-state contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeSolutionDetailsPractice,
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent
} from '../integration/uc31/helpers/solutionDetailsFixtures.js';

test('repeated completed-practice reads return the same solution step count', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const { practiceAttemptId, stateResponse } = await completeSolutionDetailsPractice(harness);
    const repeatedStateResponse = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

    assert.equal(stateResponse.status, 200);
    assert.equal(repeatedStateResponse.status, 200);
    assert.equal(stateResponse.body.completionResult.stepCount, 3);
    assert.deepEqual(repeatedStateResponse.body, stateResponse.body);
  } finally {
    await harness.close();
  }
});
