/* Purpose: Verify AT-28-04 creation failures requeue both players with preserved wait progress and later recovery. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('AT-28-04 creation failure emits delay or requeue signals and later matches on the same request ids', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingCreationFailuresRemaining: 1,
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 100,
        expansionIntervalSeconds: 10,
        initialBandValue: 100,
        timeoutSeconds: 45
      }
    }
  });

  try {
    const requesterEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );
    await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );

    const events = harness.context.rankedMatchmaking.realtime.rankedMatchmakingEventPublisher
      .listEventsForPlayer('account:account-uc28-requester')
      .filter((event) => event.requestId === requesterEntry.body.requestId)
      .map((event) => event.eventType);

    assert.equal(events.includes('ranked_queue_creation_delay'), true);
    assert.equal(events.includes('ranked_queue_requeued'), true);

    const storedRequest = harness.context.rankedMatchmaking.services.rankedMatchmakingQueueService
      .getRequest(requesterEntry.body.requestId);
    assert.equal(storedRequest.searchState, 'requeued_after_creation_failure');

    const recoveredStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );

    assert.equal(recoveredStatus.status, 200);
    assert.equal(recoveredStatus.body.requestId, requesterEntry.body.requestId);
    assert.equal(recoveredStatus.body.status, 'matched');
  } finally {
    await harness.close();
  }
});
