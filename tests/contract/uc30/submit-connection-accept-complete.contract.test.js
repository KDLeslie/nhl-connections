/* Purpose: Verify the UC-30 accepted-submission and completion contract payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSinglePlayerPracticeSubmission,
  postStartSinglePlayerPractice
} from '../../../backend/tests/helpers/http.js';
import {
  createPracticeChallengeOutcome,
  createUc30PracticeHarness,
  PRACTICE_GRAPH
} from '../../integration/uc30/helpers/practiceFixtures.js';
import { assertAcceptedSubmissionPayload } from './schemas/practiceSchemas.js';

test('accepted practice submissions return the documented active and completed payload shapes', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(
      createPracticeChallengeOutcome({
        endPlayerId: PRACTICE_GRAPH.endPlayerId,
        shortestPathLength: 3,
        startPlayerId: PRACTICE_GRAPH.startPlayerId
      })
    );
    const activeStartResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const acceptedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      activeStartResponse.body.practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );

    assert.equal(acceptedResponse.status, 200);
    assertAcceptedSubmissionPayload(acceptedResponse.body, {
      expectedStatus: 'active'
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
    const completedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      completedStartResponse.body.practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );

    assert.equal(completedResponse.status, 200);
    assertAcceptedSubmissionPayload(completedResponse.body, {
      expectedStatus: 'completed'
    });
    assert.equal(completedResponse.body.completionResult.shortestPathLength, 1);
  } finally {
    await harness.close();
  }
});
