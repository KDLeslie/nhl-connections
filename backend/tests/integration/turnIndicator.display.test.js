/* Purpose: Verify UC-08 turn indicator snapshot includes active-player, timer, and highlight-ready participant fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState } from '../helpers/http.js';
import { createTurnSubmissionHarness } from '../helpers/turn-submission-harness.js';

test('turn indicator snapshot exposes active player identity, timer, and one highlighted participant', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.activePlayerId, 'string');
    assert.equal(typeof response.body.activePlayerName, 'string');
    assert.equal(typeof response.body.remainingMs, 'number');
    assert.equal(response.body.remainingMs >= 0, true);
    assert.equal(typeof response.body.turnDurationSeconds, 'number');
    assert.equal(response.body.turnDurationSeconds > 0, true);
    assert.equal(typeof response.body.serverTimestamp, 'string');
    assert.equal(Array.isArray(response.body.participants), true);
    assert.equal(
      response.body.participants.filter((participant) => participant.isCurrentTurn).length,
      1
    );
    assert.equal(response.body.currentParticipantId, harness.submitterParticipantId);
    assert.equal(response.body.turnId, 'turn-1');
  } finally {
    await harness.close();
  }
});
