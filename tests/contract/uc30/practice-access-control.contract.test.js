/* Purpose: Verify UC-30 practice routes enforce session and same-session attempt ownership. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postExitSinglePlayerPractice,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from '../../integration/uc30/helpers/practiceFixtures.js';

test('practice routes reject missing sessions and cross-session attempt access', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    const unauthorizedStartResponse = await postStartSinglePlayerPractice(harness.app);

    assert.equal(unauthorizedStartResponse.status, 401);
    assert.equal(unauthorizedStartResponse.body.errorCode, 'practice_session_invalid');

    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    assert.equal(startResponse.status, 201);

    const foreignStateResponse = await getSinglePlayerPracticeState(
      harness.app,
      startResponse.body.practiceAttemptId,
      harness.outsiderHeaders
    );
    const foreignSubmitResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      startResponse.body.practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.outsiderHeaders
    );
    const foreignExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      startResponse.body.practiceAttemptId,
      harness.outsiderHeaders
    );

    assert.equal(foreignStateResponse.status, 403);
    assert.equal(foreignStateResponse.body.errorCode, 'practice_attempt_forbidden');
    assert.equal(foreignSubmitResponse.status, 403);
    assert.equal(foreignSubmitResponse.body.errorCode, 'practice_attempt_forbidden');
    assert.equal(foreignExitResponse.status, 403);
    assert.equal(foreignExitResponse.body.errorCode, 'practice_attempt_forbidden');
  } finally {
    await harness.close();
  }
});
