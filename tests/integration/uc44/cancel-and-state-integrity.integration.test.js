/* Purpose: Verify canceling an ambiguous submission leaves the authoritative match state unchanged. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchSubmission,
  postMatchSubmissionCancel
} from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';
import { seedAmbiguousPlayers } from '../../helpers/uc35-test-harness.js';

test('canceling an ambiguous submission keeps turn and chain state unchanged', async () => {
  const harness = await createUc44Harness();

  try {
    seedAmbiguousPlayers(harness.context);
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-cancelable',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );
    const canceled = await postMatchSubmissionCancel(
      harness.app,
      harness.matchId,
      'submission-cancelable',
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(ambiguous.status, 200);
    assert.equal(canceled.status, 200);
    assert.equal(canceled.body.validationStatus, 'canceled');
    assert.equal(after.turnId, before.turnId);
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
  } finally {
    await harness.close();
  }
});
