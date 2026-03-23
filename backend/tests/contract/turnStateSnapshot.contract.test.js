/* Purpose: Validate UC-08 GET /matches/{matchId}/turn-state snapshot contract fields and unavailable behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState } from '../helpers/http.js';
import { createTurnSubmissionHarness } from '../helpers/turn-submission-harness.js';

test('turn-state snapshot returns required contract fields for active participants', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.turnTimerService.setTurnTimer({
      durationMilliseconds: 25_000,
      matchId: harness.matchId,
      startedAt: '2026-03-20T18:00:00.000Z',
      turnId: 'turn-1'
    });

    const response = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.matchId, harness.matchId);
    assert.equal(response.body.turnId, 'turn-1');
    assert.equal(typeof response.body.activePlayerId, 'string');
    assert.equal(typeof response.body.activePlayerName, 'string');
    assert.equal(response.body.activePlayerAvatar, null);
    assert.equal(typeof response.body.remainingMs, 'number');
    assert.equal(typeof response.body.expiresAt, 'string');
    assert.equal(typeof response.body.serverTimestamp, 'string');
    assert.equal(Array.isArray(response.body.participants), true);
    assert.equal(response.body.participants.length >= 2, true);
    assert.equal(
      response.body.participants.filter((participant) => participant.isCurrentTurn).length,
      1
    );
    assert.equal(typeof response.body.participants[0].role, 'string');
    assert.equal(typeof response.body.participants[0].connectionStatus, 'string');
    assert.equal(Array.isArray(response.body.participantPresence), true);
    assert.equal(response.body.resyncState, 'idle');
  } finally {
    await harness.close();
  }
});

test('turn-state snapshot returns 503 unavailable payload when snapshot access is blocked', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchTurnStateService.setSnapshotAvailability({
      isAvailable: false,
      matchId: harness.matchId
    });

    const response = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.status, 'unavailable');
    assert.equal(typeof response.body.message, 'string');
  } finally {
    await harness.close();
  }
});
