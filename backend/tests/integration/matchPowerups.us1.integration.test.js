/* Purpose: Verify UC-14 US1 integration behavior for consumed decrement, log recording, and exact-once replay. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupResync
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('successful activation decrements exactly once, records one log entry, and replays the same outcome on retry/resync', async () => {
  const harness = await createUc13Harness();

  try {
    const observed = [];
    const unsubscribe = harness.context.matchPowerup.realtime.matchPowerupGateway.subscribeMatchUpdates(
      harness.ids.matchId,
      (event) => observed.push(event)
    );

    const activationRequestId = 'activation-uc14-us1-int-1';
    const first = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId,
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestParticipantId
        }
      },
      harness.headers.registeredParticipant
    );

    harness.control.markGuestDisconnected();
    const replay = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId,
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestParticipantId
        }
      },
      harness.headers.registeredParticipant
    );
    const resync = await postMatchPowerupResync(
      harness.app,
      harness.ids.matchId,
      {},
      harness.headers.guestParticipant
    );

    unsubscribe();

    assert.equal(first.status, 200);
    assert.equal(first.body.outcome, 'consumed');
    assert.equal(first.body.remainingUsesAfter, 0);
    assert.equal(replay.status, 200);
    assert.deepEqual(replay.body, first.body);

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 1);
    assert.equal(snapshot.powerupsByParticipant[harness.ids.registeredParticipantId][1].remainingUses, 0);

    const logs = harness.control.getMatchLogEntries();
    assert.equal(logs.length, 1);
    assert.equal(logs[0].remainingUsesAfter, 0);

    const consumedEvents = observed.filter((event) => event.eventType === 'powerup_consumed');
    assert.equal(consumedEvents.length, 1);
    assert.equal(consumedEvents[0].payload.matchLogEntryId, first.body.matchLogEntryId);
    assert.equal(consumedEvents[0].payload.stateVersion, 1);

    assert.equal(resync.status, 200);
    assert.equal(resync.body.stateVersion, 1);
  } finally {
    await harness.close();
  }
});
