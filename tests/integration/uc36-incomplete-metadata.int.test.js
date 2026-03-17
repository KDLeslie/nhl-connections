/* Purpose: Verify UC-36 incomplete metadata remains accepted, records review flags, and never fabricates missing values. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createIncompleteMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('incomplete metadata records a review flag and preserves unresolved values as null', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createIncompleteMetadataCandidates('multiple'));

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-integration-incomplete'
      }),
      harness.submitterHeaders
    );
    const storedRecord =
      harness.context.validation.services.connectionMetadataService.getStoredRecord(
        'submission-integration-incomplete'
      );

    assert.equal(response.status, 202);
    assert.deepEqual(response.body.connectionMetadata.primaryMetadata.missingFields, [
      'season',
      'game_type'
    ]);
    assert.equal(response.body.connectionMetadata.primaryMetadata.seasonLabel, null);
    assert.equal(response.body.connectionMetadata.primaryMetadata.gameType, null);
    assert.equal(storedRecord?.reviewFlag?.reasonCode, 'multiple_missing_fields');
  } finally {
    await harness.close();
  }
});
