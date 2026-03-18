/* Purpose: Verify UC-06 valid submissions append the chain once and advance to the next turn. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('valid submission updates chain once and replays the same response for idempotent retries', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-valid-integration'
      }),
      harness.submitterHeaders
    );
    const replay = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-valid-integration'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(accepted.status, 202);
    assert.deepEqual(replay, accepted);
    assert.equal(before.chainPlayerIds.length + 1, after.chainPlayerIds.length);
    assert.equal(after.chainPlayerIds[after.chainPlayerIds.length - 1], accepted.body.canonicalPlayerId);
    assert.equal(after.turnId, 'turn-2');
    assert.equal(after.activeTurnParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});
