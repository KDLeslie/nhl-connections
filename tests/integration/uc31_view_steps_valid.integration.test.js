/* Purpose: Verify completed practice attempts expose the authoritative UC-31 step count through the current results flow. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeSolutionDetailsPractice,
  createUc31PracticeHarness,
  PRACTICE_GRAPH
} from './uc31/helpers/solutionDetailsFixtures.js';

test('completed practice results show the stored solution step count and keep it aligned with the accepted chain', async () => {
  const harness = await createUc31PracticeHarness();

  try {
    const { completionResponse, stateResponse } = await completeSolutionDetailsPractice(harness);

    assert.equal(completionResponse.status, 200);
    assert.equal(completionResponse.body.attemptStatus, 'completed');
    assert.equal(completionResponse.body.completionResult.stepCount, 3);

    assert.equal(stateResponse.status, 200);
    assert.equal(stateResponse.body.status, 'completed');
    assert.equal(stateResponse.body.stepCount, 3);
    assert.equal(stateResponse.body.completionResult.stepCount, 3);
    assert.equal(stateResponse.body.chain.length, 4);
    assert.deepEqual(
      stateResponse.body.chain.map((player) => player.playerId),
      [
        PRACTICE_GRAPH.startPlayerId,
        PRACTICE_GRAPH.nearPlayerId,
        PRACTICE_GRAPH.middlePlayerId,
        PRACTICE_GRAPH.endPlayerId
      ]
    );
  } finally {
    await harness.close();
  }
});
