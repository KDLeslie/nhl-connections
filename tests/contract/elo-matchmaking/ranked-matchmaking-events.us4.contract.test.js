/* Purpose: Verify UC-28 creation-delay and requeue event contract payloads after assignment failure. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRankedMatchmakingRequest } from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('ranked event stream emits creation-delay then requeue outcomes with preserved progress semantics', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingCreationFailuresRemaining: 1
    }
  });

  try {
    await postRankedMatchmakingRequest(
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

    const playerEvents = harness.context.rankedMatchmaking.realtime.rankedMatchmakingEventPublisher
      .listEventsForPlayer('account:account-uc28-requester');
    const creationDelay = playerEvents.find((event) => event.eventType === 'ranked_queue_creation_delay');
    const requeued = playerEvents.find((event) => event.eventType === 'ranked_queue_requeued');

    assert.equal(Boolean(creationDelay), true);
    assert.equal(Boolean(requeued), true);

    assert.equal(creationDelay.payload.messageCode, 'RANKED_QUEUE_CREATION_DELAY');
    assert.equal(creationDelay.payload.preservedWaitProgress, true);
    assert.equal(creationDelay.payload.timeoutWindowReset, false);

    assert.equal(requeued.payload.messageCode, 'RANKED_QUEUE_REQUEUED');
    assert.equal(requeued.payload.preservedWaitProgress, true);
    assert.equal(requeued.payload.timeoutWindowReset, false);
  } finally {
    await harness.close();
  }
});
