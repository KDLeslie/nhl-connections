/* Purpose: Verify UC-32 invalid and unauthorized practice submissions leave state unchanged before a valid correction succeeds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSinglePlayerPracticeState,
  postSinglePlayerPracticeSubmission
} from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';

test('UC-32 invalid and unauthorized submissions keep practice state unchanged until a valid correction is accepted', async () => {
  const harness = await createPracticeHarness();

  try {
    const started = await harness.startAttempt();
    const practiceAttemptId = started.body.practiceAttemptId;

    const before = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const forbidden = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.otherHeaders
    );
    const denied = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.adminHeaders
    );
    const invalid = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Matt Savoie'
      },
      harness.ownerHeaders
    );
    const afterInvalid = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );
    const valid = await postSinglePlayerPracticeSubmission(
      harness.app,
      practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    const afterValid = await getSinglePlayerPracticeState(
      harness.app,
      practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(before.status, 200);
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'practice_attempt_forbidden');
    assert.equal(denied.status, 401);
    assert.equal(denied.body.errorCode, 'practice_session_invalid');

    assert.equal(invalid.status, 422);
    assert.equal(invalid.body.progressUnchanged, true);
    assert.equal(invalid.body.reasonCategory, 'not_teammate');
    assert.deepEqual(afterInvalid.body.currentPlayer, before.body.currentPlayer);
    assert.deepEqual(afterInvalid.body.chain, before.body.chain);
    assert.equal(afterInvalid.body.stepCount, before.body.stepCount);

    assert.equal(valid.status, 200);
    assert.equal(valid.body.submissionOutcome, 'accepted');
    assert.equal(afterValid.body.currentPlayer.playerId, '8477934');
    assert.deepEqual(
      afterValid.body.chain.map((player) => player.playerId),
      ['8478402', '8477934']
    );
  } finally {
    await harness.close();
  }
});
