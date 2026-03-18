/* Purpose: Verify UC-06 invalid-format and no-link submissions keep state unchanged and the player on turn. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('invalid format returns rejected guidance and preserves turn state', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-invalid-format-integration',
        submittedPlayerText: 'Connor McDavid!'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 422);
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.errors[0].reasonCode, 'invalid_submitted_player_text');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(after.activeTurnParticipantId, before.activeTurnParticipantId);
    assert.equal(after.turnId, before.turnId);
  } finally {
    await harness.close();
  }
});

test('non-teammate submission returns no-link rejection and keeps chain unchanged', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-no-link-integration',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal(response.body.reasonCode, 'no_qualifying_teammate_overlap');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(after.turnId, before.turnId);
  } finally {
    await harness.close();
  }
});
