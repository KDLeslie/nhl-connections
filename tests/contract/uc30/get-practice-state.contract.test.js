/* Purpose: Verify the UC-30 current-state endpoint always returns the full in-progress field set. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from '../../integration/uc30/helpers/practiceFixtures.js';
import {
  assertPracticeStartPayload,
  assertPracticeStatePayload
} from './schemas/practiceSchemas.js';

test('GET /api/practice/single-player/:practiceAttemptId returns the documented in-progress payload', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);

    assert.equal(startResponse.status, 201);
    assertPracticeStartPayload(startResponse.body);

    const stateResponse = await getSinglePlayerPracticeState(
      harness.app,
      startResponse.body.practiceAttemptId,
      harness.primaryHeaders
    );

    assert.equal(stateResponse.status, 200);
    assertPracticeStatePayload(stateResponse.body);
    assert.equal(stateResponse.body.completionResult, null);
  } finally {
    await harness.close();
  }
});
