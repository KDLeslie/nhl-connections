/* Purpose: Verify UC-31 step details are visible immediately after completion with no reload or degraded repeated read. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeSolutionDetailsPractice,
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent
} from './uc31/helpers/solutionDetailsFixtures.js';

test('immediate post-completion solution-detail reads resolve within the bounded window and stay stable', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const { practiceAttemptId } = await completeSolutionDetailsPractice(harness);
    const startedAt = Date.now();
    const firstState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const secondState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const elapsedMs = Date.now() - startedAt;

    assert.equal(firstState.status, 200);
    assert.equal(secondState.status, 200);
    assert.equal(firstState.body.completionResult.stepCount, 3);
    assert.equal(secondState.body.completionResult.stepCount, 3);
    assert.equal(elapsedMs < 1000, true);
  } finally {
    await harness.close();
  }
});
