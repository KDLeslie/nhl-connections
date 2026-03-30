/* Purpose: Verify UC-32 accepted consecutive practice submissions advance the chain one step at a time. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postSinglePlayerPracticeSubmission
} from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 valid consecutive submissions update the current player and accepted chain in order', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    const firstAccepted = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    const secondAccepted = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Zach Hyman'
      },
      harness.ownerHeaders
    );
    const finalState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(firstAccepted.status, 200);
    assert.equal(firstAccepted.body.currentPlayer.playerId, '8477934');
    assert.equal(firstAccepted.body.stepCount, 1);

    assert.equal(secondAccepted.status, 200);
    assert.equal(secondAccepted.body.currentPlayer.playerId, '8475786');
    assert.equal(secondAccepted.body.attemptStatus, 'completed');
    assert.equal(secondAccepted.body.stepCount, 2);
    assert.deepEqual(secondAccepted.body.completionResult, {
      completedAt: secondAccepted.body.completionResult.completedAt,
      outcome: 'solved',
      shortestPathLength: 2,
      stepCount: 2
    });

    assert.equal(finalState.status, 200);
    assert.equal(finalState.body.status, 'completed');
    assert.equal(finalState.body.currentPlayer.playerId, '8475786');
    assert.deepEqual(
      finalState.body.chain.map((player) => player.playerId),
      ['8478402', '8477934', '8475786']
    );
  } finally {
    await harness.close();
  }
});
