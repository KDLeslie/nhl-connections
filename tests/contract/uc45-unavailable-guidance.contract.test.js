/* Purpose: Verify the UC-45 unavailable guidance contract payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('duplicate-check unavailability returns structured retry guidance', async () => {
  const harness = await createUc45Harness({
    canonicalIdentityUnavailableRemaining: 1
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-unavailable-contract',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.retryContext.reasonCode, 'duplicate_check_temporarily_unavailable');
    assert.equal(response.body.retryContext.retryMode, 'manual_retry_allowed');
    assert.equal(response.body.retryContext.stateExpectation, 'match_progress_unchanged');
    assert.match(response.body.retryContext.guidanceMessage, /temporarily unavailable/i);
  } finally {
    await harness.close();
  }
});
