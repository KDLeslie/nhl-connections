/* Purpose: Verify UC-33 full-path review behavior for completed practice attempts, retries, and close actions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeFullPath,
  getSinglePlayerPracticeState,
  postCloseSinglePlayerPracticeFullPath,
  postSinglePlayerPracticeSubmission
} from '../../backend/tests/helpers/http.js';
import { createPracticeHarness } from '../../backend/tests/helpers/practice-harness.js';

test('UC-33 completed attempts return repeated identical full-path content', async () => {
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

    const firstResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const secondResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(firstResponse.status, 200);
    assert.equal(secondResponse.status, 200);
    assert.deepEqual(secondResponse.body.fullPath, firstResponse.body.fullPath);
    assert.deepEqual(
      firstResponse.body.fullPath.map((step) => step.playerId),
      ['8478402', '8477934', '8475786']
    );
  } finally {
    await harness.close();
  }
});

test('UC-33 keeps any owned completed attempt viewable even when it is not the most recent one', async () => {
  const harness = await createPracticeHarness();

  try {
    const firstStarted = await harness.startAttempt();
    const firstAttemptId = firstStarted.body.practiceAttemptId;

    await postSinglePlayerPracticeSubmission(
      harness.app,
      firstAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    await postSinglePlayerPracticeSubmission(
      harness.app,
      firstAttemptId,
      {
        submittedPlayerText: 'Zach Hyman'
      },
      harness.ownerHeaders
    );

    const secondStarted = await harness.startAttempt();
    const secondAttemptId = secondStarted.body.practiceAttemptId;

    const firstFullPath = await getSinglePlayerPracticeFullPath(
      harness.app,
      firstAttemptId,
      harness.ownerHeaders
    );
    const secondState = await getSinglePlayerPracticeState(
      harness.app,
      secondAttemptId,
      harness.ownerHeaders
    );

    assert.equal(firstFullPath.status, 200);
    assert.equal(secondState.status, 200);
    assert.equal(secondState.body.status, 'active');
    assert.deepEqual(
      firstFullPath.body.fullPath.map((step) => step.playerId),
      ['8478402', '8477934', '8475786']
    );
  } finally {
    await harness.close();
  }
});

test('UC-33 returns unavailable semantics before completion so partial results are never exposed', async () => {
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

    const response = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.pathStatus, 'unavailable_invalid_or_incomplete');
    assert.equal(response.body.showPath, false);
    assert.equal('fullPath' in response.body, false);
  } finally {
    await harness.close();
  }
});

test('UC-33 supports temporary failure retry recovery for otherwise valid completed attempts', async () => {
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

    const temporaryResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    harness.context.validation.services.nhlEvidenceLookupService.clearOverrides();

    const recoveredResponse = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(temporaryResponse.status, 503);
    assert.equal(temporaryResponse.body.pathStatus, 'temporary_unavailable');
    assert.equal(recoveredResponse.status, 200);
    assert.equal(recoveredResponse.body.pathStatus, 'available');
  } finally {
    await harness.close();
  }
});

test('UC-33 close requests remain read-only before and after the path is displayed', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    const earlyClose = await postCloseSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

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

    const displayed = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const lateClose = await postCloseSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const storedState = harness.context.practice.repositories.practiceRepository.findById(practiceAttemptId);

    assert.equal(earlyClose.status, 200);
    assert.equal(earlyClose.body.stateChanged, false);
    assert.equal(displayed.status, 200);
    assert.equal(lateClose.status, 200);
    assert.equal(lateClose.body.stateChanged, false);
    assert.equal(storedState.status, 'completed');
    assert.deepEqual(storedState.chainPlayerIds, ['8478402', '8477934', '8475786']);
  } finally {
    await harness.close();
  }
});

test('UC-33 preserves endpoint order for direct two-player completed paths', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt({
      endPlayerId: '8477934',
      shortestPathLength: 1
    });
    const practiceAttemptId = started.body.practiceAttemptId;

    await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );

    const response = await getSinglePlayerPracticeFullPath(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(response.status, 200);
    assert.deepEqual(
      response.body.fullPath.map((step) => step.playerId),
      ['8478402', '8477934']
    );
    assert.deepEqual(
      response.body.fullPath.map((step) => step.sequenceIndex),
      [0, 1]
    );
  } finally {
    await harness.close();
  }
});
