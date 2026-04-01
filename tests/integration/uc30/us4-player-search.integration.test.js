/* Purpose: Verify practice player search mirrors multiplayer suggestions and respects the active chain state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticePlayerSearch,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import { createPracticeChallengeOutcome, createUc30PracticeHarness } from './helpers/practiceFixtures.js';

test('practice player search suggests direct teammates and excludes already accepted chain players', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    const firstSearchResponse = await getSinglePlayerPracticePlayerSearch(
      harness.app,
      practiceAttemptId,
      {
        q: 'leon'
      },
      harness.primaryHeaders
    );

    assert.equal(firstSearchResponse.status, 200);
    assert.equal(firstSearchResponse.body.candidates.length, 1);
    assert.equal(firstSearchResponse.body.candidates[0].displayName, 'Leon Draisaitl');
    assert.equal(firstSearchResponse.body.candidates[0].canonicalPlayerId, '8477934');

    const acceptedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedCanonicalPlayerId: '8477934',
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );

    assert.equal(acceptedResponse.status, 200);
    assert.equal(acceptedResponse.body.currentPlayer.playerId, '8477934');

    const repeatedSearchResponse = await getSinglePlayerPracticePlayerSearch(
      harness.app,
      practiceAttemptId,
      {
        q: 'leon'
      },
      harness.primaryHeaders
    );

    assert.equal(repeatedSearchResponse.status, 200);
    assert.deepEqual(repeatedSearchResponse.body, {
      candidates: []
    });
  } finally {
    await harness.close();
  }
});
