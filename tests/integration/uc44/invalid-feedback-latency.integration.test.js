/* Purpose: Verify UC-44 invalid feedback returns within the 2-second acceptance target in integration runs. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('invalid feedback returns within 2 seconds for unknown-player submissions', async () => {
  const harness = await createUc44Harness();

  try {
    const startedAt = Date.now();
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-latency',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );
    const elapsedMs = Date.now() - startedAt;

    assert.equal(response.status, 409);
    assert.ok(elapsedMs <= 2_000, `expected invalid feedback within 2000ms but received ${elapsedMs}ms`);
  } finally {
    await harness.close();
  }
});
