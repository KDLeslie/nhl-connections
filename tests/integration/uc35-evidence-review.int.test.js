/* Purpose: Verify UC-35 participants can review the recorded accepted evidence reference end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionEvidenceReference,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('participants can fetch the accepted evidence-review payload after successful validation', async () => {
  const harness = await createUc35Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-review'
      }),
      harness.submitterHeaders
    );

    const evidenceResponse = await getSubmissionEvidenceReference(
      harness.app,
      harness.matchId,
      'submission-review',
      harness.submitterHeaders
    );

    assert.equal(evidenceResponse.status, 200);
    assert.equal(evidenceResponse.body.acceptedPlayerId, '8477934');
    assert.equal(evidenceResponse.body.teamDisplayName, 'Edmonton Oilers');
    assert.equal(evidenceResponse.body.seasonLabel, '2025-2026');
    assert.equal(evidenceResponse.body.gameType, 'regular_season');
  } finally {
    await harness.close();
  }
});
