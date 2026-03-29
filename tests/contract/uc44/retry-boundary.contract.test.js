/* Purpose: Verify UC-44 retry-status responses honor the inclusive 30000ms automatic boundary. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchSubmissionRetryStatus,
  postMatchSubmission
} from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('retry status stays automatic through 30000ms and switches immediately after the boundary', async () => {
  const harness = await createUc44Harness({
    validationUnavailable: true
  });

  try {
    const unavailable = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-retry-boundary',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(unavailable.status, 503);

    harness.clock.advanceByMilliseconds(30_000);
    const atBoundary = await getMatchSubmissionRetryStatus(
      harness.app,
      harness.matchId,
      'submission-retry-boundary',
      harness.submitterHeaders
    );
    assert.equal(atBoundary.status, 200);
    assert.equal(atBoundary.body.validationStatus, 'retrying');
    assert.equal(atBoundary.body.manualRetryRequired, false);

    harness.clock.advanceByMilliseconds(1);
    const afterBoundary = await getMatchSubmissionRetryStatus(
      harness.app,
      harness.matchId,
      'submission-retry-boundary',
      harness.submitterHeaders
    );
    assert.equal(afterBoundary.body.validationStatus, 'ready_for_manual_retry');
    assert.equal(afterBoundary.body.manualRetryRequired, true);
  } finally {
    await harness.close();
  }
});
