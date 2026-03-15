/* Purpose: Verify participant and admin access rules for UC-35 accepted evidence references. */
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

test('accepted evidence references are available to the submitter and admin but not other participants', async () => {
  const harness = await createUc35Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-evidence'
      }),
      harness.submitterHeaders
    );

    const submitterResponse = await getSubmissionEvidenceReference(
      harness.app,
      harness.matchId,
      'submission-evidence',
      harness.submitterHeaders
    );
    const opponentResponse = await getSubmissionEvidenceReference(
      harness.app,
      harness.matchId,
      'submission-evidence',
      harness.opponentHeaders
    );
    const adminResponse = await getSubmissionEvidenceReference(
      harness.app,
      harness.matchId,
      'submission-evidence',
      harness.adminHeaders
    );
    const missingResponse = await getSubmissionEvidenceReference(
      harness.app,
      harness.matchId,
      'missing-submission',
      harness.adminHeaders
    );

    assert.equal(submitterResponse.status, 200);
    assert.deepEqual(
      {
        acceptedPlayerId: submitterResponse.body.acceptedPlayerId,
        gameType: submitterResponse.body.gameType,
        seasonLabel: submitterResponse.body.seasonLabel,
        submissionId: submitterResponse.body.submissionId,
        teamDisplayName: submitterResponse.body.teamDisplayName,
        teamId: submitterResponse.body.teamId,
        validationStatus: submitterResponse.body.validationStatus
      },
      {
        acceptedPlayerId: '8477934',
        gameType: 'regular_season',
        seasonLabel: '2025-2026',
        submissionId: 'submission-evidence',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22',
        validationStatus: 'accepted'
      }
    );

    assert.equal(opponentResponse.status, 403);
    assert.equal(opponentResponse.body.errorCode, 'validation_evidence_forbidden');
    assert.equal(adminResponse.status, 200);
    assert.equal(missingResponse.status, 404);
    assert.equal(missingResponse.body.errorCode, 'submission_not_found');
  } finally {
    await harness.close();
  }
});
