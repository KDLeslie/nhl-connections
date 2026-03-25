/* Purpose: Validate UC-10 timeout resolution HTTP payloads against timeout-result contract requirements. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchTimeout } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('POST /api/matches/:matchId/timeout returns timeout result payload with required contract fields', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);
    const response = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.matchId, 'string');
    assert.equal(typeof response.body.participantId, 'string');
    assert.equal(response.body.reason, 'timeout');
    assert.equal(typeof response.body.resolvedAt, 'string');
    assert.equal(
      response.body.outcome === 'eliminated' || response.body.outcome === 'match_ended',
      true
    );
    assert.equal(
      response.body.winnerParticipantId === null || typeof response.body.winnerParticipantId === 'string',
      true
    );
    assert.equal(typeof response.body.idempotencyKey, 'string');
    assert.equal(typeof response.body.wasDuplicate, 'boolean');
  } finally {
    await harness.close();
  }
});

test('POST /api/matches/:matchId/timeout returns 409 while the authoritative timer is still running', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 5000
  });

  try {
    const response = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errorCode, 'timeout_not_expired');
  } finally {
    await harness.close();
  }
});
