/* Purpose: Verify UC-31 step details are exposed through the existing completed practice-state contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeSolutionDetailsPractice,
  createUc31PracticeHarness,
  SINGLE_STEP_SOLUTION
} from '../integration/uc31/helpers/solutionDetailsFixtures.js';

test('completed practice state exposes a positive step count as the UC-31 solution-details equivalent', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const { completionResponse, stateResponse } = await completeSolutionDetailsPractice(
      harness,
      SINGLE_STEP_SOLUTION
    );

    assert.equal(completionResponse.status, 200);
    assert.equal(completionResponse.body.attemptStatus, 'completed');
    assert.equal(stateResponse.status, 200);
    assert.equal(stateResponse.body.status, 'completed');
    assert.equal(Number.isInteger(stateResponse.body.completionResult.stepCount), true);
    assert.equal(stateResponse.body.completionResult.stepCount, 1);
    assert.equal(stateResponse.body.completionResult.stepCount, stateResponse.body.stepCount);
    assert.equal(stateResponse.body.completionResult.shortestPathLength, 1);
    assert.match(stateResponse.body.completionResult.completedAt, /T/);
  } finally {
    await harness.close();
  }
});
