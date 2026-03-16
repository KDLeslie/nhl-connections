/* Purpose: Verify the UC-36 alternate-context retrieval contract for accepted submissions with multiple valid contexts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionContexts,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createAlternateMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('additional valid contexts return the primary metadata and stable alternate contexts', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createAlternateMetadataCandidates());

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-contexts'
      }),
      harness.submitterHeaders
    );
    const contextsResponse = await getSubmissionConnectionContexts(
      harness.app,
      harness.matchId,
      'submission-contexts',
      harness.opponentHeaders
    );

    assert.equal(contextsResponse.status, 200);
    assert.deepEqual(contextsResponse.body, {
      acceptedPlayerId: '8477934',
      alternateContexts: [
        {
          gameType: 'playoff',
          seasonLabel: '2024-2025',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      ],
      primaryMetadata: {
        completenessStatus: 'complete',
        gameType: 'regular_season',
        seasonLabel: '2023-2024',
        teamDisplayName: 'Toronto Maple Leafs',
        teamId: '10'
      },
      submissionId: 'submission-contexts'
    });
  } finally {
    await harness.close();
  }
});
