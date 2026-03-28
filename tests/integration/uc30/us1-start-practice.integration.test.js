/* Purpose: Verify UC-30 startup retries, timeout behavior, and session-scoped attempt creation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postStartSinglePlayerPractice } from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from './helpers/practiceFixtures.js';

test('practice startup retries failed generations, succeeds on a later retry, and avoids attempts on timeout', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome({
      type: 'failed_data'
    });
    harness.queueChallengeOutcome({
      type: 'failed_data'
    });
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());

    const successResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(successResponse.status, 201);
    assert.equal(
      harness.context.practice.repositories.practiceRepository.listBySessionKey(
        harness.primarySessionKey
      ).length,
      1
    );
    assert.deepEqual(
      harness.context.practice.services.challengeGenerationPolicy
        .listGenerationLogs()
        .slice(-3)
        .map((entry) => entry.result),
      ['failed_data', 'failed_data', 'success']
    );

    harness.queueChallengeOutcome({
      type: 'timeout'
    });
    const timeoutResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(timeoutResponse.status, 504);
    assert.equal(
      harness.context.practice.repositories.practiceRepository.listBySessionKey(
        harness.primarySessionKey
      ).length,
      1
    );
    assert.equal(
      harness.context.practice.services.challengeGenerationPolicy.listGenerationLogs().at(-1)?.result,
      'failed_timeout'
    );
  } finally {
    await harness.close();
  }
});
