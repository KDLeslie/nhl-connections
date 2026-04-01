/* Purpose: Verify invalid or incomplete practice progress never reveals a completion step count in the UC-31 results surface. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../../backend/tests/helpers/http.js';
import {
  createUc31PracticeHarness,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from './uc31/helpers/solutionDetailsFixtures.js';

test('invalid and incomplete practice attempts keep solution details unavailable and preserve prior progress', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const startResponse = await startSolutionDetailsPractice(harness);
    const practiceAttemptId = startResponse.body.practiceAttemptId;
    const baselineState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);
    const invalidResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Unknown Player'
      },
      harness.primaryHeaders
    );
    const notTeammateResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    const currentState = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

    assert.equal(invalidResponse.status, 400);
    assert.match(invalidResponse.body.message, /recognized/i);
    assert.equal(notTeammateResponse.status, 422);
    assert.match(notTeammateResponse.body.message, /valid teammate/i);
    assert.equal(currentState.body.completionResult, null);
    assert.deepEqual(currentState.body, baselineState.body);
  } finally {
    await harness.close();
  }
});
