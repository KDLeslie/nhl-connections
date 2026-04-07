/* Purpose: Verify UC-16 reconnect-summary contract behavior for missed opponent live notices, ordering, and participant-only access. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 contract: reconnect summary replaces missed live notices for disconnected participants', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.markParticipantDisconnected(harness.ids.registeredOpponentParticipantId);

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const liveEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(liveEvents.length, 1);
    assert.equal(liveEvents[0].payload.recipientParticipantId, harness.ids.guestOpponentParticipantId);

    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnectSummary = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );

    assert.equal(reconnectSummary.status, 200);
    assert.equal(reconnectSummary.body.participantId, harness.ids.registeredOpponentParticipantId);
    assert.equal(reconnectSummary.body.resyncStatus, 'complete');
    assert.equal(reconnectSummary.body.summaries.length, 1);
    assert.equal(reconnectSummary.body.summaries[0].sequenceNumber, 1);
    assert.doesNotMatch(reconnectSummary.body.summaries[0].summaryMessage, /remaining\s+\w*\s*\d+/i);
  } finally {
    await harness.close();
  }
});

test('UC-16 contract: reconnect summary returns one ordered entry per missed successful use', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.markParticipantDisconnected(harness.ids.registeredOpponentParticipantId);

    const first = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(1);
    const second = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestOpponentParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnectSummary = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );

    assert.equal(reconnectSummary.status, 200);
    assert.equal(reconnectSummary.body.summaries.length, 2);
    assert.deepEqual(
      reconnectSummary.body.summaries.map((summary) => summary.sequenceNumber),
      [1, 2]
    );
    assert.notEqual(
      reconnectSummary.body.summaries[0].usageOutcomeId,
      reconnectSummary.body.summaries[1].usageOutcomeId
    );
  } finally {
    await harness.close();
  }
});

test('UC-16 contract: reconnect summary endpoint rejects admin review and outsider callers', async () => {
  const harness = await createUc16Harness();

  try {
    const asAdmin = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminReview
    );
    assert.equal(asAdmin.status, 403);

    const asOutsider = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.outsider
    );
    assert.equal(asOutsider.status, 403);
  } finally {
    await harness.close();
  }
});
