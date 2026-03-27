/* Purpose: Verify reconnect/resync restores the active invalid-submission context after a validation-unavailable flow. */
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

test('resync restores the active unavailable retry context for the reconnecting participant', async () => {
  const harness = await createUc44Harness({
    validationUnavailable: true
  });

  try {
    const unavailable = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-reconnect-unavailable',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    const resync = await postRealtimeMatchResync(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(unavailable.status, 503);
    assert.equal(resync.status, 200);
    assert.equal(
      resync.body.invalidSubmissionContext.retryContext.reasonCode,
      'validation_unavailable'
    );
  } finally {
    await harness.close();
  }
});
