/* Purpose: Verify UC-34 give-up and optimal-solution review flows through the live practice API. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeFullPath,
  postGiveUpSinglePlayerPractice,
  postSinglePlayerPracticeSubmission
} from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('giving up reveals the optimal solution path and blocks further submissions', async () => {
  const harness = await createPracticeHarness();

  try {
    const startResponse = await harness.startAttempt();
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    const unavailableResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    assert.equal(unavailableResponse.status, 409);
    assert.equal(unavailableResponse.body.pathStatus, 'unavailable_invalid_or_incomplete');

    const giveUpResponse = await postGiveUpSinglePlayerPractice(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    assert.equal(giveUpResponse.status, 200);
    assert.equal(giveUpResponse.body.status, 'completed');
    assert.deepEqual(giveUpResponse.body.completionResult, {
      completedAt: giveUpResponse.body.completionResult.completedAt,
      outcome: 'gave_up',
      shortestPathLength: 2,
      stepCount: 0
    });

    const optimalSolutionResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    assert.equal(optimalSolutionResponse.status, 200);
    assert.equal(optimalSolutionResponse.body.pathStatus, 'available');
    assert.equal(optimalSolutionResponse.body.startPlayer.displayName, 'Connor McDavid');
    assert.equal(optimalSolutionResponse.body.endPlayer.displayName, 'Zach Hyman');
    assert.deepEqual(
      optimalSolutionResponse.body.fullPath.map((step) => step.displayName),
      ['Connor McDavid', 'Leon Draisaitl', 'Zach Hyman']
    );
    assert.equal(typeof optimalSolutionResponse.body.displayLatencyMs, 'number');

    const rejectedSubmissionResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    assert.equal(rejectedSubmissionResponse.status, 409);
    assert.equal(rejectedSubmissionResponse.body.errorCode, 'practice_attempt_not_active');
    assert.equal(rejectedSubmissionResponse.body.status, 'completed');
    assert.equal(rejectedSubmissionResponse.body.completionResult.outcome, 'gave_up');
  } finally {
    await harness.close();
  }
});

test('non-owners cannot read another session\'s optimal-solution review payload', async () => {
  const harness = await createPracticeHarness();

  try {
    const startResponse = await harness.startAttempt();
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    await postGiveUpSinglePlayerPractice(harness.app, practiceAttemptId, harness.ownerHeaders);

    const deniedResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.otherHeaders
    );
    assert.equal(deniedResponse.status, 403);
    assert.equal(typeof deniedResponse.body.message, 'string');
    assert.equal('fullPath' in deniedResponse.body, false);
    assert.equal('startPlayer' in deniedResponse.body, false);
    assert.equal('endPlayer' in deniedResponse.body, false);
  } finally {
    await harness.close();
  }
});
