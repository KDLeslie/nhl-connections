/* Purpose: Verify UC-30 rejections preserve state and exits distinguish abandoned versus completed attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postExitSinglePlayerPractice,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import {
  createPracticeChallengeOutcome,
  createUc30PracticeHarness,
  PRACTICE_GRAPH
} from './helpers/practiceFixtures.js';

test('practice rejections preserve state and exit semantics keep active and completed attempts distinct', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const activeStartResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const activeAttemptId = activeStartResponse.body.practiceAttemptId;
    const beforeState = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );

    const invalidResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      activeAttemptId,
      {
        submittedPlayerText: 'Unknown Player'
      },
      harness.primaryHeaders
    );
    const afterInvalidState = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );

    const notTeammateResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      activeAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    const afterNotTeammateState = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );

    const repeatedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      activeAttemptId,
      {
        submittedPlayerText: 'Connor McDavid'
      },
      harness.primaryHeaders
    );
    const afterRepeatedState = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );

    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      currentPlayerId: PRACTICE_GRAPH.startPlayerId,
      dependencyName: 'neo4j',
      submittedCanonicalPlayerId: PRACTICE_GRAPH.nearPlayerId
    });
    const unavailableResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      activeAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );
    const afterUnavailableState = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );
    harness.clearValidationOverrides();

    const activeExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );
    const abandonedStateResponse = await getSinglePlayerPracticeState(
      harness.app,
      activeAttemptId,
      harness.primaryHeaders
    );

    harness.queueChallengeOutcome(
      createPracticeChallengeOutcome({
        endPlayerId: PRACTICE_GRAPH.branchPlayerId,
        shortestPathLength: 1,
        startPlayerId: PRACTICE_GRAPH.middlePlayerId
      })
    );
    const completedStartResponse = await postStartSinglePlayerPractice(
      harness.app,
      harness.primaryHeaders
    );
    const completedAttemptId = completedStartResponse.body.practiceAttemptId;
    const completionResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      completedAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    const completedExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      completedAttemptId,
      harness.primaryHeaders
    );
    const completedStateResponse = await getSinglePlayerPracticeState(
      harness.app,
      completedAttemptId,
      harness.primaryHeaders
    );

    assert.equal(invalidResponse.status, 400);
    assert.deepEqual(afterInvalidState.body, beforeState.body);
    assert.equal(notTeammateResponse.status, 422);
    assert.deepEqual(afterNotTeammateState.body, beforeState.body);
    assert.equal(repeatedResponse.status, 409);
    assert.deepEqual(afterRepeatedState.body, beforeState.body);
    assert.equal(unavailableResponse.status, 503);
    assert.deepEqual(afterUnavailableState.body, beforeState.body);

    assert.equal(activeExitResponse.status, 200);
    assert.equal(activeExitResponse.body.status, 'abandoned');
    assert.equal(abandonedStateResponse.body.status, 'abandoned');
    assert.equal(abandonedStateResponse.body.completionResult, null);

    assert.equal(completionResponse.status, 200);
    assert.equal(completionResponse.body.attemptStatus, 'completed');
    assert.equal(completedExitResponse.status, 200);
    assert.equal(completedExitResponse.body.status, 'completed');
    assert.equal(completedExitResponse.body.completionShown, true);
    assert.equal(completedStateResponse.body.status, 'completed');
    assert.equal(completedStateResponse.body.completionResult.shortestPathLength, 1);
  } finally {
    await harness.close();
  }
});
