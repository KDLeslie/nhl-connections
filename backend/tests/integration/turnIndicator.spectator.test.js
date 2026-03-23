/* Purpose: Verify UC-08 spectator turn-state visibility while gameplay submissions remain blocked. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('spectators can read turn-state snapshots but cannot submit gameplay actions', async () => {
  const harness = await createTurnSubmissionHarness({
    includeSpectatorParticipant: true
  });

  try {
    const snapshot = await getMatchTurnState(harness.app, harness.matchId, {}, harness.spectatorHeaders);
    const blockedSubmission = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'turn-indicator-spectator-blocked'
      }),
      harness.spectatorHeaders
    );

    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.body.isSpectator, true);
    assert.equal(typeof snapshot.body.activePlayerId, 'string');
    assert.equal(typeof snapshot.body.remainingMs, 'number');

    assert.equal(blockedSubmission.status, 403);
    assert.equal(blockedSubmission.body.errorCode, 'match_submission_forbidden');
  } finally {
    await harness.close();
  }
});
