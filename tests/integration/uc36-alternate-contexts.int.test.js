/* Purpose: Verify UC-36 alternate-context review does not mutate the accepted primary metadata snapshot. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionContexts,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createAlternateMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('alternate-context review returns stable additional contexts without changing the primary accepted snapshot', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createAlternateMetadataCandidates());

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-alternates'
      }),
      harness.submitterHeaders
    );
    const beforeRecord =
      harness.context.validation.services.connectionMetadataService.getStoredRecord(
        'submission-alternates'
      );
    const contextsResponse = await getSubmissionConnectionContexts(
      harness.app,
      harness.matchId,
      'submission-alternates',
      harness.submitterHeaders
    );
    const afterRecord =
      harness.context.validation.services.connectionMetadataService.getStoredRecord(
        'submission-alternates'
      );

    assert.equal(contextsResponse.status, 200);
    assert.equal(contextsResponse.body.alternateContexts.length, 2);
    assert.deepEqual(beforeRecord?.snapshot, afterRecord?.snapshot);
    assert.equal(afterRecord?.liveResult.alternateContextCount, 2);
  } finally {
    await harness.close();
  }
});
