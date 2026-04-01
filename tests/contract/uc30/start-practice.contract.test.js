/* Purpose: Verify the UC-30 start endpoint success, retry-failure, and timeout contract payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postStartSinglePlayerPractice } from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from '../../integration/uc30/helpers/practiceFixtures.js';
import { assertPracticeStartPayload } from './schemas/practiceSchemas.js';

test('POST /api/practice/single-player/start returns the documented success, failure, and timeout payloads', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const successResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(successResponse.status, 201);
    assertPracticeStartPayload(successResponse.body);

    harness.queueChallengeOutcome({
      type: 'failed_data'
    });
    harness.queueChallengeOutcome({
      type: 'failed_data'
    });
    harness.queueChallengeOutcome({
      type: 'failed_data'
    });
    const failureResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(failureResponse.status, 503);
    assert.equal(failureResponse.body.status, 'challenge_generation_failed');
    assert.equal(failureResponse.body.automaticAttempts, 3);
    assert.equal(failureResponse.body.retryAction, 'manual_try_again');

    harness.queueChallengeOutcome({
      type: 'timeout'
    });
    const timeoutResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(timeoutResponse.status, 504);
    assert.equal(timeoutResponse.body.status, 'challenge_generation_timeout');
    assert.equal(timeoutResponse.body.timeoutMs, 15000);
    assert.equal(timeoutResponse.body.retryAction, 'manual_try_again');
  } finally {
    await harness.close();
  }
});
