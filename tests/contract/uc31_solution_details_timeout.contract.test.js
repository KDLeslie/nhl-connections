/* Purpose: Verify current 503 unavailability paths do not fabricate UC-31 solution step details before completion. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../../backend/tests/helpers/http.js';
import {
  createUc31PracticeHarness,
  PRACTICE_GRAPH,
  readSolutionDetailsEquivalent,
  startSolutionDetailsPractice
} from '../integration/uc31/helpers/solutionDetailsFixtures.js';

test('dependency-unavailable practice attempts keep solution details unavailable with no numeric count', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const startResponse = await startSolutionDetailsPractice(harness);
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      currentPlayerId: PRACTICE_GRAPH.startPlayerId,
      dependencyName: 'neo4j',
      submittedCanonicalPlayerId: PRACTICE_GRAPH.nearPlayerId
    });

    const unavailableResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );
    const stateResponse = await readSolutionDetailsEquivalent(harness, practiceAttemptId);

    assert.equal(unavailableResponse.status, 503);
    assert.equal(stateResponse.status, 200);
    assert.equal(stateResponse.body.status, 'active');
    assert.equal(stateResponse.body.completionResult, null);
    assert.equal(stateResponse.body.stepCount, 0);
  } finally {
    await harness.close();
  }
});
