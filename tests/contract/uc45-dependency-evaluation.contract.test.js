/* Purpose: Verify the UC-45 dependency evaluation contract payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionDependencyEvaluation,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('dependency evaluation endpoint exposes availability and fallback policy', async () => {
  const harness = await createUc45Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-dependency-eval',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    const response = await getSubmissionDependencyEvaluation(
      harness.app,
      harness.matchId,
      'uc45-dependency-eval',
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.submissionId, 'uc45-dependency-eval');
    assert.equal(response.body.canonicalIdentityDependencyStatus, 'available');
    assert.equal(response.body.usedPlayerRecordDependencyStatus, 'available');
    assert.equal(response.body.fallbackPolicy, 'fail_closed_reject_submission');
    assert.equal(response.body.fallbackTriggerCondition, 'any_required_dependency_unavailable');
    assert.equal(response.body.fallbackApplied, false);
  } finally {
    await harness.close();
  }
});
