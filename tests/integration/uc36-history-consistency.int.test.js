/* Purpose: Verify UC-36 history replay remains stable after the match completes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionMetadataHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('history replay returns the same primary snapshot after match completion', async () => {
  const harness = await createUc36Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-history-consistency'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.matchRuntimeService.setMatchStatus(
      harness.matchId,
      'completed'
    );

    const firstHistory = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-history-consistency',
      harness.opponentHeaders
    );
    const secondHistory = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-history-consistency',
      harness.adminHeaders
    );

    assert.deepEqual(firstHistory.body, secondHistory.body);
    assert.deepEqual(firstHistory.body.primaryMetadata, response.body.connectionMetadata.primaryMetadata);
  } finally {
    await harness.close();
  }
});
