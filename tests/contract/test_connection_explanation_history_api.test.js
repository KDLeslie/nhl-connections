/* Purpose: Verify the UC-39 historical explanation API contract for accepted submissions. */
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

test('history explanation retrieval returns the stored accepted snapshot contract', async () => {
  const harness = await createUc39Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-history-explanation'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-history-explanation',
      harness.submitterHeaders
    );

    assert.equal(historyResponse.status, 200);
    assert.deepEqual(historyResponse.body, {
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 0,
      matchesLiveAcceptedSnapshot: true,
      primaryExplanation: {
        completenessStatus: 'complete',
        explanationText:
          'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-history-explanation'
    });
  } finally {
    await harness.close();
  }
});
