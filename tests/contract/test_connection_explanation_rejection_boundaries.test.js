/* Purpose: Verify UC-39 rejected submissions do not emit accepted-connection explanation contracts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationHistory,
  getSubmissionConnectionExplanationSupportingRecords,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createExplanationCandidate,
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('rejected submissions show invalid feedback and never emit accepted explanation events or history snapshots', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates([
    createExplanationCandidate({
      qualifies: false,
      supportingGameId: 'reject-1'
    })
  ]);

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-rejected-explanation'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-rejected-explanation',
      harness.submitterHeaders
    );
    const supportingRecordsResponse = await getSubmissionConnectionExplanationSupportingRecords(
      harness.app,
      harness.matchId,
      'submission-rejected-explanation',
      harness.submitterHeaders
    );
    const explanationEvents =
      harness.context.validation.realtime.connectionExplanationChannel.listPublishedEvents(
        harness.matchId
      );

    assert.equal(response.status, 409);
    assert.equal('connectionExplanation' in response.body, false);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal(explanationEvents.length, 0);
    assert.equal(historyResponse.status, 404);
    assert.equal(supportingRecordsResponse.status, 404);
  } finally {
    await harness.close();
  }
});
