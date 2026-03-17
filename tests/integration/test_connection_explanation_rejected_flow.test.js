/* Purpose: Verify UC-39 rejected submissions stay outside accepted-explanation storage, history, and realtime flows. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createExplanationCandidate,
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('invalid submissions return rejection feedback only and do not create accepted explanation artifacts', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates([
    createExplanationCandidate({
      qualifies: false,
      supportingGameId: 'reject-flow-1'
    })
  ]);

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-rejected-flow'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-rejected-flow',
      harness.submitterHeaders
    );
    const storedRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'submission-rejected-flow'
      );
    const explanationEvents =
      harness.context.validation.realtime.connectionExplanationChannel.listPublishedEvents(
        harness.matchId
      );
    const matchState = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal('connectionExplanation' in response.body, false);
    assert.equal(historyResponse.status, 404);
    assert.equal(storedRecord, null);
    assert.deepEqual(explanationEvents, []);
    assert.equal(matchState?.turnId, 'turn-1');
  } finally {
    await harness.close();
  }
});
