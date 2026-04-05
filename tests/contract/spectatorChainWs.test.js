/* Purpose: Verify the UC-22 spectator-chain realtime channel emits documented snapshot, update, restricted, resync, and error payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../helpers/uc22-test-harness.js';

test('spectator chain realtime channel emits update, snapshot, and resync-required payloads', async () => {
  const harness = await createUc22Harness();

  try {
    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc22SubmissionPayload(),
      harness.submitterHeaders
    );
    assert.equal(acceptedResponse.status, 202);

    const resyncService = harness.context.spectate.services.spectatorChainResyncService;
    resyncService.publishSnapshot({
      correlationId: 'corr-1',
      matchId: harness.matchId
    });
    resyncService.requestAuthoritativeResync({
      correlationId: 'corr-2',
      matchId: harness.matchId,
      reason: 'out_of_order_update'
    });

    const events =
      harness.context.spectate.realtime.spectatorChainWs.listPublishedEvents(harness.matchId);
    assert.deepEqual(
      events.map((event) => event.eventType),
      ['chain.update', 'chain.snapshot', 'chain.resync_required', 'chain.snapshot']
    );
    assert.equal(events[0].payload.entry.entryIndex, 1);
    assert.equal(events[0].payload.entry.playerId, '8477934');
    assert.equal(events[0].payload.entry.playerName, 'Leon Draisaitl');
    assert.equal(events[1].payload.correlationId, 'corr-1');
    assert.equal(events[2].payload.reason, 'out_of_order_update');
    assert.equal(events[3].payload.correlationId, 'corr-2');
  } finally {
    await harness.close();
  }
});

test('spectator chain realtime channel emits restricted and error payloads for blocked or failed snapshots', async () => {
  const restrictedHarness = await createUc22Harness({
    restrictedLive: true
  });

  try {
    restrictedHarness.context.spectate.services.spectatorChainResyncService.publishSnapshot({
      matchId: restrictedHarness.matchId
    });

    const restrictedEvent =
      restrictedHarness.context.spectate.realtime.spectatorChainWs.listPublishedEvents(
        restrictedHarness.matchId
      )[0];
    assert.equal(restrictedEvent.eventType, 'chain.restricted');
    assert.equal(restrictedEvent.payload.visibilityStatus, 'restricted_live');
    assert.equal(restrictedEvent.payload.message, 'Chain view unavailable in this match.');
  } finally {
    await restrictedHarness.close();
  }

  const failingHarness = await createUc22Harness();

  try {
    assert.throws(
      () =>
        failingHarness.context.spectate.services.spectatorChainResyncService.publishSnapshot({
          matchId: 'match-missing'
        }),
      /No active match exists/
    );

    const errorEvent =
      failingHarness.context.spectate.realtime.spectatorChainWs.listPublishedEvents(
        'match-missing'
      )[0];
    assert.equal(errorEvent.eventType, 'chain.error');
    assert.equal(errorEvent.payload.errorCode, 'match_not_found');
    assert.equal(errorEvent.payload.retryable, false);
  } finally {
    await failingHarness.close();
  }
});
