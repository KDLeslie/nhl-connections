/* Purpose: Verify queue notification reconnect/resync keeps canonical status without duplicate terminal outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('queue reconnect/resync recovers canonical state and avoids duplicate contradictory terminal events', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 75,
        expansionIntervalSeconds: 5,
        initialBandValue: 20,
        timeoutSeconds: 11
      }
    }
  });

  try {
    const queued = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    harness.control.advanceSeconds(6);
    const afterReconnect = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );

    harness.control.advanceSeconds(6);
    const timedOutOnce = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );
    const timedOutTwice = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );

    assert.equal(afterReconnect.body.requestId, queued.body.requestId);
    assert.equal(afterReconnect.body.status, 'searching_expanded_band');
    assert.equal(afterReconnect.body.messageCode, 'RANKED_QUEUE_EXPANDED');

    assert.equal(timedOutOnce.body.status, 'timed_out');
    assert.equal(timedOutOnce.body.messageCode, 'RANKED_QUEUE_NO_MATCH_FOUND');
    assert.equal(timedOutTwice.body.status, 'timed_out');

    const streamEvents = harness.context.rankedMatchmaking.realtime.rankedMatchmakingEventPublisher
      .listEventsForPlayer('account:account-uc28-requester')
      .filter((event) => event.requestId === queued.body.requestId);
    const terminalEvents = streamEvents.filter((event) => event.eventType === 'ranked_queue_no_match_found');

    assert.equal(terminalEvents.length, 1);
    assert.equal(
      streamEvents.every((event) => event.requestId === queued.body.requestId),
      true
    );
  } finally {
    await harness.close();
  }
});
