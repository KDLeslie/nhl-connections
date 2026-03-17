/* Purpose: Verify UC-39 accepted explanation display, persistence, and next-turn progression behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('accepted explanations persist one authoritative snapshot for live and history while advancing to the next turn', async () => {
  const harness = await createUc39Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-primary-flow'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-primary-flow',
      harness.submitterHeaders
    );
    const storedRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'submission-primary-flow'
      );
    const matchState = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 202);
    assert.equal(response.body.connectionExplanation.historyRecorded, true);
    assert.equal(response.body.connectionExplanation.nextTurnReady, true);
    assert.match(response.body.connectionExplanation.primaryExplanation.explanationText, /teammates/u);
    assert.deepEqual(
      historyResponse.body.primaryExplanation,
      response.body.connectionExplanation.primaryExplanation
    );
    assert.equal(storedRecord?.snapshot.submissionId, 'submission-primary-flow');
    assert.equal(matchState?.turnId, 'turn-2');
    assert.equal(matchState?.activeTurnParticipantId, 'participant-opponent');
  } finally {
    await harness.close();
  }
});
