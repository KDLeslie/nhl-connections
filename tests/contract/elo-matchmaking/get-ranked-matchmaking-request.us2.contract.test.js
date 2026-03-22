/* Purpose: Validate UC-28 expanded-search, timeout, and reconnect-safe canonical status semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('GET ranked status reports expanded-search and timeout outcomes without duplicate terminal events', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 75,
        expansionIntervalSeconds: 5,
        initialBandValue: 25,
        timeoutSeconds: 9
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
    const expanded = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );

    harness.control.advanceSeconds(4);
    const timedOutFirst = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );
    const timedOutSecond = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );

    assert.equal(expanded.status, 200);
    assert.equal(expanded.body.status, 'searching_expanded_band');
    assert.equal(expanded.body.activeBandState, 'expanded');
    assert.equal(expanded.body.messageCode, 'RANKED_QUEUE_EXPANDED');

    assert.equal(timedOutFirst.status, 200);
    assert.equal(timedOutFirst.body.status, 'timed_out');
    assert.equal(timedOutFirst.body.messageCode, 'RANKED_QUEUE_NO_MATCH_FOUND');
    assert.equal(timedOutSecond.status, 200);
    assert.equal(timedOutSecond.body.status, 'timed_out');

    const events = harness.context.rankedMatchmaking.realtime.rankedMatchmakingEventPublisher
      .listEventsForPlayer('account:account-uc28-requester')
      .filter((event) => event.requestId === queued.body.requestId);
    const terminalEvents = events.filter((event) => event.eventType === 'ranked_queue_no_match_found');

    assert.equal(terminalEvents.length, 1);
  } finally {
    await harness.close();
  }
});
