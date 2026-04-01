/* Purpose: Verify repeated UC-31 reads stay internally consistent for both completed and incomplete practice attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeSolutionDetailsPractice,
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from './uc31/helpers/solutionDetailsFixtures.js';

test('repeated solution-detail reads stay stable for both available and unavailable equivalents', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const completedAttempt = await completeSolutionDetailsPractice(harness);
    const repeatedCompletedState = await readSolutionDetailsEquivalent(
      harness,
      completedAttempt.practiceAttemptId
    );

    const activeStartResponse = await startSolutionDetailsPractice(harness);
    const firstUnavailableState = await readSolutionDetailsEquivalent(
      harness,
      activeStartResponse.body.practiceAttemptId
    );
    const secondUnavailableState = await readSolutionDetailsEquivalent(
      harness,
      activeStartResponse.body.practiceAttemptId
    );

    assert.deepEqual(repeatedCompletedState.body, completedAttempt.stateResponse.body);
    assert.equal(completedAttempt.stateResponse.body.completionResult.stepCount, 3);
    assert.equal(firstUnavailableState.body.completionResult, null);
    assert.deepEqual(secondUnavailableState.body, firstUnavailableState.body);
  } finally {
    await harness.close();
  }
});
