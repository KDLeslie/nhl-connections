/* Purpose: Verify UC-08 turn indicator snapshots move highlight and timer ownership after a valid turn advance. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('turn indicator snapshots update active participant and avoid duplicate highlights after turn advance', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'turn-indicator-advance'
      }),
      harness.submitterHeaders
    );
    const after = await getMatchTurnState(harness.app, harness.matchId, {}, harness.opponentHeaders);

    assert.equal(before.status, 200);
    assert.equal(accepted.status, 202);
    assert.equal(after.status, 200);
    assert.equal(before.body.currentParticipantId, harness.submitterParticipantId);
    assert.equal(after.body.currentParticipantId, harness.opponentParticipantId);
    assert.equal(after.body.turnId, 'turn-2');
    assert.equal(
      after.body.participants.filter((participant) => participant.isCurrentTurn).length,
      1
    );
    assert.equal(after.body.isCurrentUsersTurn, true);
  } finally {
    await harness.close();
  }
});
