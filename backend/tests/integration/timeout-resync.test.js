/* Purpose: Verify UC-10 timer drift resync endpoint returns authoritative state and timeout fallback details. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchTimeoutResync,
  postMatchTimeout
} from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('timer resync snapshot returns authoritative timer values and increments version', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 2000
  });

  try {
    const first = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const second = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const resyncEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'timer.resync');

    assert.equal(first.status, 200);
    assert.equal(first.body.turnId, harness.turnId);
    assert.equal(typeof first.body.remainingMs, 'number');
    assert.equal(first.body.timeoutResult, null);
    assert.equal(second.status, 200);
    assert.equal(second.body.version, first.body.version + 1);
    assert.equal(resyncEvents.length, 2);
  } finally {
    await harness.close();
  }
});

test('timer resync includes timeout result after authoritative timeout resolution', async () => {
  const harness = await createTurnTimeoutHarness({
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

    const resync = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    assert.equal(resolved.status, 200);
    assert.equal(resync.status, 200);
    assert.equal(resync.body.timeoutResult.reason, 'timeout');
    assert.equal(resync.body.timeoutResult.participantId, harness.submitterParticipantId);
  } finally {
    await harness.close();
  }
});
