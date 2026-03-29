/* Purpose: Verify UC-15 timing targets for live feedback delivery and reconnect summary restoration windows. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 integration: successful explicit feedback is published within the 2-second target window', async () => {
  const harness = await createUc15Harness();

  try {
    const beforeActivationIso = harness.clock.now().toISOString();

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

    const explicitEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    const deliveryLatencyMs =
      Date.parse(explicitEvent.payload.publishedAt) - Date.parse(beforeActivationIso);

    assert.equal(deliveryLatencyMs >= 0, true);
    assert.equal(deliveryLatencyMs <= 2000, true);
  } finally {
    await harness.close();
  }
});

test('UC-15 integration: reconnect summaries restore missed outcomes within 5 seconds', async () => {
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
    const outcomeCreatedAt = harness.control.getFeedbackSnapshot().outcomes[0].createdAt;

    harness.control.advanceMilliseconds(3200);

    const reconnectResponse = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );

    assert.equal(reconnectResponse.status, 200);
    assert.equal(reconnectResponse.body.summaries.length, 1);

    const latencyMs =
      Date.parse(reconnectResponse.body.summaries[0].publishedAt) -
      Date.parse(outcomeCreatedAt);

    assert.equal(latencyMs >= 0, true);
    assert.equal(latencyMs <= 5000, true);
  } finally {
    await harness.close();
  }
});
