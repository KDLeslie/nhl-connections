/* Purpose: Verify UC-32 accepted practice submissions return the documented progression payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSinglePlayerPracticeSubmission } from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 accepted submissions return progressed chain state for the practice owner', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const response = await postSinglePlayerPracticeSubmission(
      harness.app,
      started.body.practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.submissionOutcome, 'accepted');
    assert.equal(response.body.attemptStatus, 'active');
    assert.equal(response.body.stepCount, 1);
    assert.deepEqual(response.body.currentPlayer, {
      displayName: 'Leon Draisaitl',
      playerId: '8477934'
    });
    assert.deepEqual(response.body.chain, [
      {
        displayName: 'Connor McDavid',
        playerId: '8478402'
      },
      {
        displayName: 'Leon Draisaitl',
        playerId: '8477934'
      }
    ]);
    assert.equal(response.body.completionResult ?? null, null);

    assert.equal('accountId' in response.body, false);
    assert.equal('email' in response.body, false);
    assert.equal('sessionKey' in response.body, false);
  } finally {
    await harness.close();
  }
});
