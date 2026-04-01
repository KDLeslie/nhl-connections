/* Purpose: Verify only the owning session can read the UC-31 solution-step equivalent. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from './uc31/helpers/solutionDetailsFixtures.js';

test('cross-session access to solution details is denied without mutating the owner view', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const startResponse = await startSolutionDetailsPractice(harness);
    const practiceAttemptId = startResponse.body.practiceAttemptId;
    const ownerState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const foreignState = await readSolutionDetailsEquivalent(
      harness,
      practiceAttemptId,
      harness.outsiderHeaders
    );
    const ownerStateAfterForeignRead = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

    assert.equal(ownerState.status, 200);
    assert.equal(foreignState.status, 403);
    assert.equal(foreignState.body.errorCode, 'practice_attempt_forbidden');
    assert.deepEqual(ownerStateAfterForeignRead.body, ownerState.body);
  } finally {
    await harness.close();
  }
});
