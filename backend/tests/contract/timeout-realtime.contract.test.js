/* Purpose: Validate UC-10 realtime timeout events (`timeout.resolved`, `timer.resync`) include required payload fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchTimeoutResync,
  postMatchTimeout
} from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('timeout realtime contract publishes timer.resync and timeout.resolved payloads with deterministic shape', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    const resyncResponse = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    harness.clock.advanceByMilliseconds(1200);
    const timeoutResponse = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(harness.matchId);
    const resyncEvent = events.find((event) => event.eventType === 'timer.resync');
    const timeoutEvent = events.find((event) => event.eventType === 'timeout.resolved');

    assert.equal(resyncResponse.status, 200);
    assert.equal(timeoutResponse.status, 200);

    assert.equal(typeof resyncEvent?.payload?.matchId, 'string');
    assert.equal(typeof resyncEvent?.payload?.activeParticipantId, 'string');
    assert.equal(typeof resyncEvent?.payload?.expiresAt, 'string');
    assert.equal(typeof resyncEvent?.payload?.version, 'number');

    assert.equal(typeof timeoutEvent?.payload?.matchId, 'string');
    assert.equal(typeof timeoutEvent?.payload?.participantId, 'string');
    assert.equal(timeoutEvent?.payload?.reason, 'timeout');
    assert.equal(typeof timeoutEvent?.payload?.resolvedAt, 'string');
    assert.equal(
      timeoutEvent?.payload?.outcome === 'eliminated' || timeoutEvent?.payload?.outcome === 'match_ended',
      true
    );
  } finally {
    await harness.close();
  }
});
