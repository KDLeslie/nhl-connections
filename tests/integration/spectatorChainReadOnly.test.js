/* Purpose: Verify spectators cannot mutate match state while using spectator-chain access. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../helpers/uc22-test-harness.js';

test('registered and guest spectators are blocked from match submission routes', async () => {
  const registeredHarness = await createUc22Harness();

  try {
    const registeredBlockedResponse = await postMatchSubmission(
      registeredHarness.app,
      registeredHarness.matchId,
      createUc22SubmissionPayload({
        submissionId: 'submission-registered-spectator'
      }),
      registeredHarness.spectatorHeaders
    );
    assert.equal(registeredBlockedResponse.status, 403);
    assert.equal(registeredBlockedResponse.body.errorCode, 'match_submission_forbidden');
  } finally {
    await registeredHarness.close();
  }

  const guestHarness = await createUc22Harness({
    spectatorType: 'guest_user'
  });

  try {
    const guestBlockedResponse = await postMatchSubmission(
      guestHarness.app,
      guestHarness.matchId,
      createUc22SubmissionPayload({
        submissionId: 'submission-guest-spectator'
      }),
      guestHarness.spectatorHeaders
    );
    assert.equal(guestBlockedResponse.status, 403);
    assert.equal(guestBlockedResponse.body.errorCode, 'match_submission_forbidden');
  } finally {
    await guestHarness.close();
  }
});
