/* Purpose: Verify UC-15 reconnect-summary integration restores missed feedback without replaying stale live events. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 integration: reconnect summary replaces missed explicit feedback and keeps one current authoritative outcome', async () => {
  const harness = await createUc15Harness();

  try {
    harness.control.markInitiatorDisconnected();

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    harness.control.advanceMilliseconds(2500);

    const reconnectSummary = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );

    assert.equal(reconnectSummary.status, 200);
    assert.equal(reconnectSummary.body.summaries.length, 1);

    const summary = reconnectSummary.body.summaries[0];
    assert.equal(summary.authoritativeStateVersion, activation.body.stateVersion);
    assert.equal(summary.feedbackOutcomeId.length > 0, true);
    assert.equal(summary.historyEntryId.length > 0, true);

    const snapshot = harness.control.getFeedbackSnapshot();
    const reconnectDeliveryRecord = snapshot.deliveryRecords.find(
      (record) =>
        record.recipientParticipantId === harness.ids.initiatorParticipantId &&
        record.feedbackOutcomeId === summary.feedbackOutcomeId
    );

    assert.equal(reconnectDeliveryRecord.deliveryStatus, 'replaced_by_reconnect_summary');
    assert.equal(reconnectDeliveryRecord.deliveryMode, 'reconnect_summary');
    assert.equal(summary.authoritativeStateVersion, snapshot.lastStateVersion);
  } finally {
    await harness.close();
  }
});

test('UC-15 integration: connected participants do not receive reconnect summaries for already delivered explicit events', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.affectedParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const reconnectSummary = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );

    assert.equal(reconnectSummary.status, 200);
    assert.equal(reconnectSummary.body.summaries.length, 0);
  } finally {
    await harness.close();
  }
});
