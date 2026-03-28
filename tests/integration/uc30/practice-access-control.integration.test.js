/* Purpose: Verify UC-30 practice access control blocks unauthorized sessions without mutating state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postExitSinglePlayerPractice,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from './helpers/practiceFixtures.js';

test('cross-session practice access is denied and leaves the owner state unchanged', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const practiceAttemptId = startResponse.body.practiceAttemptId;
    const beforeState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.primaryHeaders
    );

    const foreignStateResponse = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.outsiderHeaders
    );
    const foreignSubmitResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.outsiderHeaders
    );
    const foreignExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      practiceAttemptId,
      harness.outsiderHeaders
    );
    const afterState = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.primaryHeaders
    );

    assert.equal(foreignStateResponse.status, 403);
    assert.equal(foreignSubmitResponse.status, 403);
    assert.equal(foreignExitResponse.status, 403);
    assert.deepEqual(afterState.body, beforeState.body);
  } finally {
    await harness.close();
  }
});
