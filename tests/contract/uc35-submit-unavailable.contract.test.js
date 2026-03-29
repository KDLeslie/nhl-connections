/* Purpose: Verify the UC-35 temporary-unavailable response contract for recoverable validation outages. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('temporary validation outages return the documented unavailable contract payload', async () => {
  const harness = await createUc35Harness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-unavailable'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.submissionId, 'submission-unavailable');
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.reasonCode, 'validation_unavailable');
    assert.equal(response.body.retryContext.reasonCode, 'validation_unavailable');
    assert.equal(response.body.retryContext.retryMode, 'auto_retry_then_manual');
    assert.equal(response.body.retryContext.stateExpectation, 'match_progress_unchanged');
    assert.match(response.body.message, /temporarily unavailable/u);
  } finally {
    await harness.close();
  }
});
