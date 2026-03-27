/* Purpose: Verify UC-44 reconnect/resync payloads include the active invalid-submission context before further input. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchSubmission,
  postRealtimeMatchResync
} from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('resync payload includes the active invalid-submission context after a rejection', async () => {
  const harness = await createUc44Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-resync-context',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );

    const resync = await postRealtimeMatchResync(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(resync.status, 200);
    assert.equal(resync.body.invalidSubmissionContext.submissionId, 'submission-resync-context');
    assert.equal(resync.body.invalidSubmissionContext.validationStatus, 'rejected_no_evidence');
  } finally {
    await harness.close();
  }
});
