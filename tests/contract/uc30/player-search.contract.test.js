/* Purpose: Verify the UC-30 practice player-search endpoint returns multiplayer-style suggestion payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticePlayerSearch,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from '../../integration/uc30/helpers/practiceFixtures.js';
import { assertPracticePlayerSearchPayload } from './schemas/practiceSchemas.js';

test('GET /api/practice/single-player/:practiceAttemptId/player-search returns documented candidate payloads', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    const searchResponse = await getSinglePlayerPracticePlayerSearch(
      harness.app,
      practiceAttemptId,
      {
        q: 'leon'
      },
      harness.primaryHeaders
    );

    assert.equal(searchResponse.status, 200);
    assertPracticePlayerSearchPayload(searchResponse.body);
    assert.equal(searchResponse.body.candidates.length > 0, true);
  } finally {
    await harness.close();
  }
});
