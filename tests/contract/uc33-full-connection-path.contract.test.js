/* Purpose: Verify UC-33 full-path retrieval and close endpoints expose the documented owner-scoped contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeFullPath,
  postCloseSinglePlayerPracticeFullPath,
  postSinglePlayerPracticeSubmission
} from '../../backend/tests/helpers/http.js';
import { createPracticeHarness } from '../../backend/tests/helpers/practice-harness.js';

test('UC-33 full-path contract returns ordered path data for the owner and blocks non-owner access', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Zach Hyman'
      },
      harness.ownerHeaders
    );

    const ownerResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const otherResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.otherHeaders
    );

    assert.equal(ownerResponse.status, 200);
    assert.equal(ownerResponse.body.attemptId, practiceAttemptId);
    assert.equal(ownerResponse.body.pathStatus, 'available');
    assert.equal(ownerResponse.body.fullSequenceVisible, true);
    assert.equal(ownerResponse.body.orderIndicatorMode, 'explicit_sequence_index');
    assert.equal(typeof ownerResponse.body.displayLatencyMs, 'number');
    assert.deepEqual(
      ownerResponse.body.fullPath.map((step) => step.sequenceIndex),
      [0, 1, 2]
    );
    assert.deepEqual(
      ownerResponse.body.fullPath.map((step) => step.playerId),
      ['8478402', '8477934', '8475786']
    );
    assert.equal(
      ownerResponse.body.fullPath.every(
        (step) =>
          typeof step.displayName === 'string' &&
          typeof step.teamContext === 'string' &&
          typeof step.overlapSeasonContext === 'string'
      ),
      true
    );
    assert.equal(otherResponse.status, 403);
    assert.equal(otherResponse.body.errorCode, 'practice_attempt_forbidden');
  } finally {
    await harness.close();
  }
});

test('UC-33 unavailable and close contracts return non-misleading review payloads', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    const unavailableResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const closeResponse = await postCloseSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(unavailableResponse.status, 409);
    assert.deepEqual(unavailableResponse.body, {
      attemptId: practiceAttemptId,
      message:
        'Full path review is unavailable until this practice attempt is completed with a valid chain.',
      pathStatus: 'unavailable_invalid_or_incomplete',
      showPath: false
    });
    assert.equal(closeResponse.status, 200);
    assert.deepEqual(closeResponse.body, {
      attemptId: practiceAttemptId,
      message: 'Full path review closed.',
      pathStatus: 'closed',
      stateChanged: false
    });
  } finally {
    await harness.close();
  }
});

test('UC-33 temporary-unavailable contract preserves retry metadata for recoverable retrieval failures', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Zach Hyman'
      },
      harness.ownerHeaders
    );

    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      currentPlayerId: '8478402',
      dependencyName: 'nhl_data_store',
      submittedCanonicalPlayerId: '8477934'
    });

    const response = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(response.status, 503);
    assert.deepEqual(response.body, {
      attemptEligibilityUnchanged: true,
      attemptId: practiceAttemptId,
      interruptionRecoverable: true,
      message: 'The full connection path is temporarily unavailable. Please retry.',
      nextStep: 'retry_manually',
      pathStatus: 'temporary_unavailable',
      retryEligible: true,
      showPath: false
    });
  } finally {
    await harness.close();
  }
});
