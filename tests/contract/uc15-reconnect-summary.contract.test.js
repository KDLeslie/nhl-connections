/* Purpose: Verify UC-15 reconnect-summary contract behavior for missed live explicit feedback delivery. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackHistory,
  getMatchPowerupFeedbackReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 contract: reconnect summary returns one authoritative replacement and aligned state snapshot', async () => {
  const harness = await createUc15Harness();

  try {
    const disconnected = harness.control.markInitiatorDisconnected();
    assert.equal(disconnected, true);

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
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
    assert.equal(reconnectSummary.body.matchId, harness.ids.matchId);
    assert.equal(reconnectSummary.body.participantId, harness.ids.initiatorParticipantId);
    assert.equal(reconnectSummary.body.resyncStatus, 'complete');
    assert.equal(Array.isArray(reconnectSummary.body.summaries), true);
    assert.equal(reconnectSummary.body.summaries.length, 1);
    assert.equal(reconnectSummary.body.summaries[0].authoritativeStateVersion, activation.body.stateVersion);

    const history = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.entries.length, 1);
    assert.equal(
      reconnectSummary.body.summaries[0].feedbackOutcomeId,
      history.body.entries[0].feedbackOutcomeId
    );

    const snapshot = harness.control.getFeedbackSnapshot();
    const deliveryRecord = snapshot.deliveryRecords.find(
      (record) =>
        record.recipientParticipantId === harness.ids.initiatorParticipantId &&
        record.feedbackOutcomeId === reconnectSummary.body.summaries[0].feedbackOutcomeId
    );
    assert.equal(deliveryRecord.deliveryStatus, 'replaced_by_reconnect_summary');
    assert.equal(deliveryRecord.deliveryMode, 'reconnect_summary');
  } finally {
    await harness.close();
  }
});

test('UC-15 contract: reconnect summary route rejects admin and outsider callers', async () => {
  const harness = await createUc15Harness();

  try {
    const outsiderAttempt = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.outsider
    );
    assert.equal(outsiderAttempt.status, 403);

    const adminAttempt = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminReview
    );
    assert.equal(adminAttempt.status, 403);
  } finally {
    await harness.close();
  }
});
