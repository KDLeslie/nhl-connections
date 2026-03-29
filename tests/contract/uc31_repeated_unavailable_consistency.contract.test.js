/* Purpose: Verify repeated unavailable UC-31 reads stay stable while a practice attempt remains incomplete. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from '../integration/uc31/helpers/solutionDetailsFixtures.js';

test('repeated active-practice reads preserve the same unavailable solution-details equivalent', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const startResponse = await startSolutionDetailsPractice(harness);
    const practiceAttemptId = startResponse.body.practiceAttemptId;
    const firstState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const secondState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

    assert.equal(firstState.status, 200);
    assert.equal(firstState.body.status, 'active');
    assert.equal(firstState.body.completionResult, null);
    assert.deepEqual(secondState.body, firstState.body);
  } finally {
    await harness.close();
  }
});
