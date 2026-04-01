/* Purpose: Verify the UC-30 structured rejection payloads for every documented rejection class. */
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
import { assertStructuredRejectionPayload } from './schemas/practiceSchemas.js';

test('practice rejections return the documented structured payload fields', async () => {
  const harness = await createUc30PracticeHarness();

  try {
    harness.queueChallengeOutcome(createPracticeChallengeOutcome());
    const startResponse = await postStartSinglePlayerPractice(harness.app, harness.primaryHeaders);
    const practiceAttemptId = startResponse.body.practiceAttemptId;

    const invalidResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Not A Real Player'
      },
      harness.primaryHeaders
    );
    assert.equal(invalidResponse.status, 400);
    assertStructuredRejectionPayload(invalidResponse.body, {
      expectedNextStep: 'submit_recognized_player',
      expectedReasonCategory: 'invalid_player',
      expectedSubmissionOutcome: 'rejected_invalid_player'
    });

    const notTeammateResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.primaryHeaders
    );
    assert.equal(notTeammateResponse.status, 422);
    assertStructuredRejectionPayload(notTeammateResponse.body, {
      expectedNextStep: 'submit_valid_teammate',
      expectedReasonCategory: 'not_teammate',
      expectedSubmissionOutcome: 'rejected_not_teammate'
    });

    const repeatedResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Connor McDavid'
      },
      harness.primaryHeaders
    );
    assert.equal(repeatedResponse.status, 409);
    assertStructuredRejectionPayload(repeatedResponse.body, {
      expectedNextStep: 'submit_new_player',
      expectedReasonCategory: 'repeated_player',
      expectedSubmissionOutcome: 'rejected_repeated_player'
    });

    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      currentPlayerId: PRACTICE_GRAPH.startPlayerId,
      dependencyName: 'neo4j',
      submittedCanonicalPlayerId: PRACTICE_GRAPH.nearPlayerId
    });
    const unavailableResponse = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.primaryHeaders
    );
    assert.equal(unavailableResponse.status, 503);
    assertStructuredRejectionPayload(unavailableResponse.body, {
      expectedNextStep: 'retry_submission',
      expectedReasonCategory: 'dependency_unavailable',
      expectedSubmissionOutcome: 'rejected_dependency_unavailable'
    });
  } finally {
    await harness.close();
  }
});
