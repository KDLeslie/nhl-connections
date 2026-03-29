/* Purpose: Verify UC-44 operational-signal reads are restricted to the submitter or an admin. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchSubmissionOperationalSignals,
  postMatchSubmission
} from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('signal reads reject other participants and allow admins', async () => {
  const harness = await createUc44Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-signal-access',
        submittedPlayerText: 'Missing Player'
      }),
      harness.submitterHeaders
    );

    const opponentRead = await getMatchSubmissionOperationalSignals(
      harness.app,
      harness.matchId,
      'submission-signal-access',
      harness.opponentHeaders
    );
    const adminRead = await getMatchSubmissionOperationalSignals(
      harness.app,
      harness.matchId,
      'submission-signal-access',
      harness.adminHeaders
    );

    assert.equal(opponentRead.status, 403);
    assert.equal(adminRead.status, 200);
    assert.equal(adminRead.body.submissionId, 'submission-signal-access');
  } finally {
    await harness.close();
  }
});
