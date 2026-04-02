/* Purpose: Verify UC-45 fail-closed fallback on dependency unavailability. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionDependencyEvaluation,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('dependency unavailability triggers validation-unavailable rejection', async () => {
  const harness = await createUc45Harness({
    usedPlayerRecordUnavailableRemaining: 1
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-fallback',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    const evaluation = await getSubmissionDependencyEvaluation(
      harness.app,
      harness.matchId,
      'uc45-fallback',
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(evaluation.status, 200);
    assert.equal(evaluation.body.usedPlayerRecordDependencyStatus, 'unavailable');
    assert.equal(evaluation.body.fallbackApplied, true);
  } finally {
    await harness.close();
  }
});
