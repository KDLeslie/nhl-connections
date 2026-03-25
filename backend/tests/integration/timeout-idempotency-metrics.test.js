/* Purpose: Measure SC-003 timeout idempotency by verifying duplicate events do not re-apply elimination state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchTimeout } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('duplicate timeout events keep elimination state single-application and return duplicate metadata', async () => {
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
    const second = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const third = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const timeoutEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'timeout.resolved');
    const eliminatedParticipantIds = harness.context.validation.services.matchRuntimeService
      .getMatch(harness.matchId)
      .eliminatedParticipantIds;

    assert.equal(first.body.wasDuplicate, false);
    assert.equal(second.body.wasDuplicate, true);
    assert.equal(third.body.wasDuplicate, true);
    assert.equal(eliminatedParticipantIds.length, 1);
    assert.equal(timeoutEvents.length, 1);
  } finally {
    await harness.close();
  }
});
