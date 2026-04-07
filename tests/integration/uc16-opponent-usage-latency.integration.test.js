/* Purpose: Verify UC-16 timing targets for live opponent usage delivery, rapid ordering stability, and reconnect-summary restoration latency. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupReconnectSummary,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 integration: successful live opponent notices publish within the 2-second target window', async () => {
  const harness = await createUc16Harness();

  try {
    const startMs = harness.clock.now().getTime();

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

    assert.equal(liveEvents.length, 2);
    for (const event of liveEvents) {
      const elapsed = new Date(event.payload.publishedAt).getTime() - startMs;
      assert.ok(elapsed <= 2000, `expected <= 2000ms live notice latency, got ${elapsed}`);
    }
  } finally {
    await harness.close();
  }
});

test('UC-16 integration: rapid-sequence notices remain ordered without merge or replacement', async () => {
  const harness = await createUc16Harness();

  try {
    await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(2);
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

    const eventsForRegisteredOpponent = harness.control
      .getOpponentUsageEvents()
      .filter(
        (event) =>
          event.eventType === 'opponent_powerup_usage' &&
          event.payload.recipientParticipantId === harness.ids.registeredOpponentParticipantId
      );

    assert.deepEqual(
      eventsForRegisteredOpponent.map((event) => event.payload.sequenceNumber),
      [1, 2]
    );
  } finally {
    await harness.close();
  }
});

test('UC-16 integration: reconnect summaries restore missed usage within the 5-second target window', async () => {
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

    const snapshot = harness.control.getOpponentUsageSnapshot();
    const outcomeCreatedAtMs = new Date(snapshot.outcomes[0].createdAt).getTime();

    harness.control.advanceMilliseconds(4000);
    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnect = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );

    assert.equal(reconnect.status, 200);
    assert.equal(reconnect.body.summaries.length, 1);

    const reconnectPublishedAtMs = new Date(reconnect.body.summaries[0].publishedAt).getTime();
    const elapsed = reconnectPublishedAtMs - outcomeCreatedAtMs;
    assert.ok(elapsed <= 5000, `expected <= 5000ms reconnect recovery latency, got ${elapsed}`);
  } finally {
    await harness.close();
  }
});
