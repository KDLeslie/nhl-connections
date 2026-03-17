/* Purpose: Verify the UC-36 incomplete-metadata contract for live and historical payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionMetadataHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createIncompleteMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('incomplete metadata stays accepted, exposes a transparency notice, and preserves null fields', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createIncompleteMetadataCandidates('season'));

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-incomplete'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-incomplete',
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.connectionMetadata.primaryMetadata.seasonLabel, null);
    assert.deepEqual(response.body.connectionMetadata.primaryMetadata.missingFields, ['season']);
    assert.match(response.body.connectionMetadata.transparencyNotice, /connection accepted/i);
    assert.match(response.body.connectionMetadata.transparencyNotice, /season/i);
    assert.equal(historyResponse.body.primaryMetadata.seasonLabel, null);
    assert.equal('transparencyNotice' in historyResponse.body, true);
  } finally {
    await harness.close();
  }
});
