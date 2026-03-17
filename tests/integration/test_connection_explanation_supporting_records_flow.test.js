/* Purpose: Verify UC-39 multi-record explanation review leaves the accepted authoritative outcome unchanged. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationSupportingRecords,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createMultipleSupportingRecordCandidates,
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('participants can review additional supporting records without mutating the primary accepted explanation', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates(createMultipleSupportingRecordCandidates());

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-supporting-flow'
      }),
      harness.submitterHeaders
    );
    const beforeRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'submission-supporting-flow'
      );
    const supportingResponse = await getSubmissionConnectionExplanationSupportingRecords(
      harness.app,
      harness.matchId,
      'submission-supporting-flow',
      harness.opponentHeaders
    );
    const afterRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'submission-supporting-flow'
      );

    assert.equal(response.status, 202);
    assert.equal(response.body.connectionExplanation.additionalSupportingRecordCount, 2);
    assert.equal(supportingResponse.status, 200);
    assert.equal(supportingResponse.body.supportingRecords.length, 2);
    assert.deepEqual(beforeRecord?.snapshot, afterRecord?.snapshot);
    assert.equal(afterRecord?.liveResult.additionalSupportingRecordCount, 2);
  } finally {
    await harness.close();
  }
});
