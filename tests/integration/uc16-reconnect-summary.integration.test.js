/* Purpose: Verify UC-16 integration behavior for reconnect-time summary replacement and stale-live suppression. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 integration: reconnect summary replaces missed live notice and is not replayed as stale live', async () => {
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

    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnect = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );
    assert.equal(reconnect.status, 200);
    assert.equal(reconnect.body.summaries.length, 1);

    const secondReconnect = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );
    assert.equal(secondReconnect.status, 200);
    assert.equal(secondReconnect.body.summaries.length, 0);

    const snapshot = harness.control.getOpponentUsageSnapshot();
    const delivery = snapshot.deliveryRecords.find(
      (record) => record.recipientParticipantId === harness.ids.registeredOpponentParticipantId
    );
    assert.equal(delivery.deliveryMode, 'reconnect_summary');
    assert.equal(delivery.deliveryStatus, 'replaced_by_summary');
  } finally {
    await harness.close();
  }
});

test('UC-16 integration: reconnect summary returns ordered entries for multiple missed uses', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.markParticipantDisconnected(harness.ids.registeredOpponentParticipantId);

    await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(4);
    await postMatchPowerupActivation(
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

    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnect = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );

    assert.equal(reconnect.status, 200);
    assert.equal(reconnect.body.summaries.length, 2);
    assert.deepEqual(
      reconnect.body.summaries.map((summary) => summary.sequenceNumber),
      [1, 2]
    );
  } finally {
    await harness.close();
  }
});
