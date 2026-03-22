/* Purpose: Verify UC-39 additional supporting-record retrieval and explicit empty-result behavior. */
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

test('supporting-record retrieval returns additional records for multi-record accepted submissions and an explicit empty array otherwise', async () => {
  const harness = await createUc39Harness();

  try {
    harness.setExplanationCandidates(createMultipleSupportingRecordCandidates());
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-supporting-multi'
      }),
      harness.submitterHeaders
    );
    const multiRecordResponse = await getSubmissionConnectionExplanationSupportingRecords(
      harness.app,
      harness.matchId,
      'submission-supporting-multi',
      harness.submitterHeaders
    );

    assert.equal(multiRecordResponse.status, 200);
    assert.equal(multiRecordResponse.body.supportingRecords.length, 2);
    assert.equal(multiRecordResponse.body.primaryExplanation.teamDisplayName, 'Toronto Maple Leafs');

    harness.setExplanationCandidates([
      {
        qualifies: true,
        supportingGameId: 'single-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ], {
      currentPlayerId: '8477934',
      submittedCanonicalPlayerId: '8475786'
    });
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-supporting-empty',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );
    const emptyRecordResponse = await getSubmissionConnectionExplanationSupportingRecords(
      harness.app,
      harness.matchId,
      'submission-supporting-empty',
      harness.submitterHeaders
    );

    assert.equal(emptyRecordResponse.status, 200);
    assert.deepEqual(emptyRecordResponse.body.supportingRecords, []);
  } finally {
    await harness.close();
  }
});
