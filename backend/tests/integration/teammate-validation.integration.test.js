/* Purpose: Verify UC-11 valid, invalid, and unsupported-league submissions preserve authoritative match behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('valid teammate submission commits once, invalid submissions preserve state, and unsupported league is rejected', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-integration-valid'
      }),
      harness.submitterHeaders
    );
    const afterAccepted = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(accepted.status, 202);
    assert.equal(afterAccepted.chainPlayerIds.includes(accepted.body.canonicalPlayerId), true);

    const invalid = await postMatchSubmission(
      harness.app,
      harness.matchId,
      {
        submissionId: 'uc11-integration-invalid',
        submittedPlayerText: 'Matt Savoie',
        turnId: 'turn-2'
      },
      harness.opponentHeaders
    );
    const afterInvalid = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(invalid.status, 409);
    assert.equal(invalid.body.validationStatus, 'rejected_no_evidence');
    assert.deepEqual(afterInvalid.chainPlayerIds, afterAccepted.chainPlayerIds);

    harness.context.validation.services.nhlEvidenceLookupService.setEvidenceOverride({
      candidates: [
        {
          supportingGameId: 'unsupported-game-1',
          supportingGameType: 'regular_season',
          supportingLeague: 'ahl',
          supportingSeasonLabel: '2016-2017',
          supportingTeamId: '88'
        }
      ],
      currentPlayerId: afterInvalid.currentPlayerId,
      submittedCanonicalPlayerId: '8483512'
    });

    const unsupported = await postMatchSubmission(
      harness.app,
      harness.matchId,
      {
        submissionId: 'uc11-integration-unsupported',
        submittedPlayerText: 'Matt Savoie',
        turnId: 'turn-2'
      },
      harness.opponentHeaders
    );
    const afterUnsupported = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(unsupported.status, 409);
    assert.equal(unsupported.body.errors[0].reasonCode, 'unsupported_league');
    assert.deepEqual(afterUnsupported.chainPlayerIds, afterInvalid.chainPlayerIds);
  } finally {
    await harness.close();
  }
});
