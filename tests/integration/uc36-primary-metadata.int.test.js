/* Purpose: Verify UC-36 primary metadata is persisted, replayable, and mirrored into the accepted validation event. */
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

test('accepted primary metadata is stored once and replayed identically through history and the validation event', async () => {
  const harness = await createUc36Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-primary'
      }),
      harness.submitterHeaders
    );
    const storedRecord =
      harness.context.validation.services.connectionMetadataService.getStoredRecord(
        'submission-primary'
      );
    const historyResponse = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-primary',
      harness.submitterHeaders
    );
    const [validationEvent] =
      harness.context.validation.realtime.connectionValidationPublisher.listPublishedEvents(
        harness.matchId
      );

    assert.equal(response.status, 202);
    assert.equal(storedRecord?.snapshot.submissionId, 'submission-primary');
    assert.deepEqual(historyResponse.body.primaryMetadata, response.body.connectionMetadata.primaryMetadata);
    assert.deepEqual(validationEvent.connectionMetadata, response.body.connectionMetadata);
  } finally {
    await harness.close();
  }
});
