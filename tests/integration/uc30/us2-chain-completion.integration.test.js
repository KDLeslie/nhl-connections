/* Purpose: Verify UC-30 accepted submissions advance the chain and completion reveals final metrics once. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import {
  createPracticeChallengeOutcome,
  createUc30PracticeHarness,
  PRACTICE_GRAPH
} from './helpers/practiceFixtures.js';

test('accepted practice submissions advance the chain and completed attempts lock with final metrics', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(
      createPracticeChallengeOutcome({
        endPlayerId: PRACTICE_GRAPH.endPlayerId,
        shortestPathLength: 3,
        startPlayerId: PRACTICE_GRAPH.startPlayerId
      })
    );
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    const firstAcceptedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );
    const secondAcceptedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Zach Hyman'
      },
      harness.primaryHeaders
    );
    const completionResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Ryan Nugent-Hopkins'
      },
      harness.primaryHeaders
    );
    const lockedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    const completedStateResponse = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.primaryHeaders
    );

    assert.equal(firstAcceptedResponse.status, 200);
    assert.equal(firstAcceptedResponse.body.stepCount, 1);
    assert.equal(firstAcceptedResponse.body.chain.length, 2);

    assert.equal(secondAcceptedResponse.status, 200);
    assert.equal(secondAcceptedResponse.body.stepCount, 2);
    assert.equal(secondAcceptedResponse.body.chain.length, 3);
    assert.equal('completionResult' in secondAcceptedResponse.body, false);

    assert.equal(completionResponse.status, 200);
    assert.equal(completionResponse.body.attemptStatus, 'completed');
    assert.equal(completionResponse.body.stepCount, 3);
    assert.deepEqual(completionResponse.body.chain.map((player) => player.playerId), [
      PRACTICE_GRAPH.startPlayerId,
      PRACTICE_GRAPH.nearPlayerId,
      PRACTICE_GRAPH.middlePlayerId,
      PRACTICE_GRAPH.endPlayerId
    ]);
    assert.equal(completionResponse.body.completionResult.shortestPathLength, 3);

    assert.equal(lockedResponse.status, 409);
    assert.equal(lockedResponse.body.errorCode, 'practice_attempt_not_active');
    assert.equal(lockedResponse.body.status, 'completed');
    assert.equal(lockedResponse.body.completionResult.shortestPathLength, 3);

    assert.equal(completedStateResponse.status, 200);
    assert.equal(completedStateResponse.body.status, 'completed');
    assert.equal(completedStateResponse.body.completionResult.shortestPathLength, 3);
  } finally {
    await harness.close();
  }
});
