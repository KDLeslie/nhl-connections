/* Purpose: Verify chain realtime integration for updated payload delivery and resync failure signaling. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('valid submissions publish one chain.updated event with ordered snapshot payload', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'chain-realtime-updated-event'
      }),
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 202);

    const chainUpdatedEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'chain.updated');

    assert.equal(chainUpdatedEvents.length, 1);
    assert.equal(chainUpdatedEvents[0].payload.matchId, harness.matchId);
    assert.equal(chainUpdatedEvents[0].payload.version, 2);
    assert.deepEqual(
      chainUpdatedEvents[0].payload.entries.map((entry) => entry.orderIndex),
      [0, 1]
    );
    assert.equal(chainUpdatedEvents[0].payload.entries[1].displayName, 'Leon Draisaitl');
    assert.equal(chainUpdatedEvents[0].payload.entries[1].explanationDetail.supportingRecords.length >= 1, true);
  } finally {
    await harness.close();
  }
});

test('resync failures publish chain.resync_required followed by chain.resync_failed for the same match', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    assert.throws(
      () => harness.context.validation.services.chainResyncService.requestResync({
        matchId: 'missing-chain-match',
        requestContext: 'resync'
      }),
      /No authoritative chain exists/u
    );

    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents('missing-chain-match');

    assert.deepEqual(
      events.map((event) => event.eventType),
      ['chain.resync_required', 'chain.resync_failed']
    );
    assert.equal(events[0].payload.reason, 'mismatch');
    assert.match(events[1].payload.error, /No authoritative chain exists/u);
  } finally {
    await harness.close();
  }
});
