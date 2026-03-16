/* Purpose: Verify the UC-36 historical metadata API contract for accepted submissions. */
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

test('history metadata retrieval returns the stored accepted snapshot contract', async () => {
  const harness = await createUc36Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-history'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'submission-history',
      harness.submitterHeaders
    );

    assert.equal(historyResponse.status, 200);
    assert.deepEqual(historyResponse.body, {
      acceptedPlayerId: '8477934',
      alternateContextCount: 0,
      matchesLiveAcceptedSnapshot: true,
      primaryMetadata: {
        completenessStatus: 'complete',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-history'
    });
  } finally {
    await harness.close();
  }
});
