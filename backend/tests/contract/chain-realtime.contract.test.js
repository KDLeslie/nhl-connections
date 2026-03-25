/* Purpose: Validate chain realtime event payload contracts for update and resync lifecycle events. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('chain.updated event payload includes required fields from authoritative snapshot', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'chain-realtime-contract-updated'
      }),
      harness.submitterHeaders
    );

    const chainUpdatedEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'chain.updated');

    assert.equal(typeof chainUpdatedEvent.payload.matchId, 'string');
    assert.equal(typeof chainUpdatedEvent.payload.version, 'number');
    assert.equal(typeof chainUpdatedEvent.payload.lastUpdatedAt, 'string');
    assert.equal(Array.isArray(chainUpdatedEvent.payload.entries), true);
    assert.equal(chainUpdatedEvent.payload.entries.length >= 2, true);

    const newestEntry = chainUpdatedEvent.payload.entries.at(-1);
    assert.equal(typeof newestEntry.entryId, 'string');
    assert.equal(typeof newestEntry.orderIndex, 'number');
    assert.equal(typeof newestEntry.playerId, 'string');
    assert.equal(typeof newestEntry.displayName, 'string');
    assert.equal(typeof newestEntry.submittedAt, 'string');
    assert.equal(typeof newestEntry.submittedByParticipantId, 'string');
    assert.equal(typeof newestEntry.explanationDetail, 'object');
    assert.equal(Array.isArray(newestEntry.explanationDetail.supportingRecords), true);
  } finally {
    await harness.close();
  }
});

test('chain resync lifecycle events include required reason and error fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    assert.throws(
      () => harness.context.validation.services.chainResyncService.requestResync({
        matchId: 'missing-chain-contract-match',
        reason: 'out_of_order',
        requestContext: 'resync'
      }),
      /No authoritative chain exists/u
    );

    const events = harness.context.validation.realtime.turnChannel
      .listPublishedEvents('missing-chain-contract-match');
    const requiredEvent = events.find((event) => event.eventType === 'chain.resync_required');
    const failedEvent = events.find((event) => event.eventType === 'chain.resync_failed');

    assert.equal(requiredEvent.payload.matchId, 'missing-chain-contract-match');
    assert.equal(requiredEvent.payload.reason, 'out_of_order');
    assert.equal(failedEvent.payload.matchId, 'missing-chain-contract-match');
    assert.match(failedEvent.payload.error, /No authoritative chain exists/u);
  } finally {
    await harness.close();
  }
});
