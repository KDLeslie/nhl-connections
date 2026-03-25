/* Purpose: Verify UC-10 authoritative timeout resolution updates match state and emits deterministic realtime payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchTimeout } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('timeout resolution eliminates the active participant, advances turn, and publishes timeout.resolved', async () => {
  const harness = await createTurnTimeoutHarness({
    includeDisconnectedParticipant: true,
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);

    const resolved = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const updatedMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const timeoutEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'timeout.resolved');

    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.reason, 'timeout');
    assert.equal(resolved.body.outcome, 'eliminated');
    assert.equal(resolved.body.participantId, harness.submitterParticipantId);
    assert.equal(updatedMatch.activeTurnParticipantId, harness.opponentParticipantId);
    assert.equal(updatedMatch.turnId, 'turn-2');
    assert.equal(updatedMatch.eliminatedParticipantIds.includes(harness.submitterParticipantId), true);
    assert.equal(timeoutEvent?.payload?.matchId, harness.matchId);
    assert.equal(timeoutEvent?.payload?.reason, 'timeout');
  } finally {
    await harness.close();
  }
});

test('duplicate timeout resolution requests for the same turn return the existing authoritative result', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);

    const first = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const duplicate = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    assert.equal(first.status, 200);
    assert.equal(duplicate.status, 200);
    assert.equal(first.body.idempotencyKey, duplicate.body.idempotencyKey);
    assert.equal(duplicate.body.wasDuplicate, true);
  } finally {
    await harness.close();
  }
});
