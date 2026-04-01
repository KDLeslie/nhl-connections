/* Purpose: Verify the UC-30 exit endpoint preserves completed attempts and abandons active attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postExitSinglePlayerPractice,
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import {
  createPracticeChallengeOutcome,
  createUc30PracticeHarness,
  PRACTICE_GRAPH
} from '../../integration/uc30/helpers/practiceFixtures.js';
import { assertPracticeExitPayload } from './schemas/practiceSchemas.js';

test('practice exit returns abandoned for active attempts and completed for finished attempts', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const activeStartResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const activeExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      activeStartResponse.body.practiceAttemptId,
      harness.primaryHeaders
    );

    assert.equal(activeExitResponse.status, 200);
    assertPracticeExitPayload(activeExitResponse.body, {
      expectedCompletionShown: false,
      expectedStatus: 'abandoned'
    });

    harness.queueChallengeOutcome(
      createPracticeChallengeOutcome({
        endPlayerId: PRACTICE_GRAPH.branchPlayerId,
        shortestPathLength: 1,
        startPlayerId: PRACTICE_GRAPH.middlePlayerId
      })
    );
    const completedStartResponse = await postStartSinglePlayerPractice(
      harness.app,
      harness.primaryHeaders
    );
    const completedSubmissionResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      completedStartResponse.body.practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    assert.equal(completedSubmissionResponse.status, 200);

    const completedExitResponse = await postExitSinglePlayerPractice(
      harness.app,
      completedStartResponse.body.practiceAttemptId,
      harness.primaryHeaders
    );

    assert.equal(completedExitResponse.status, 200);
    assertPracticeExitPayload(completedExitResponse.body, {
      expectedCompletionShown: true,
      expectedStatus: 'completed'
    });
  } finally {
    await harness.close();
  }
});
