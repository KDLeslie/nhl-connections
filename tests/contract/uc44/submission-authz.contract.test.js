/* Purpose: Verify UC-44 submission-scoped routes enforce session and participant authorization. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchSubmissionRetryStatus,
  postMatchSubmissionCancel
} from '../../../backend/tests/helpers/http.js';
import { createUc44Harness } from '../../helpers/uc44-test-harness.js';

test('retry-status and cancel routes reject unauthenticated access', async () => {
  const harness = await createUc44Harness();

  try {
    const retryStatus = await getMatchSubmissionRetryStatus(
      harness.app,
      harness.matchId,
      'submission-missing-auth'
    );
    const cancel = await postMatchSubmissionCancel(
      harness.app,
      harness.matchId,
      'submission-missing-auth'
    );

    assert.equal(retryStatus.status, 401);
    assert.equal(cancel.status, 401);
  } finally {
    await harness.close();
  }
});
