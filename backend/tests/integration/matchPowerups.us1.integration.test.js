/* Purpose: Verify UC-13 US1 integration behavior for accepted activation, state-version advance, and live delivery. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('valid targeted activation produces one state-version advance and one live state-applied event', async () => {
  const harness = await createUc13Harness();

  try {
    const observed = [];
    const unsubscribe = harness.context.matchPowerup.realtime.matchPowerupGateway.subscribeMatchUpdates(
      harness.ids.matchId,
      (event) => observed.push(event)
    );

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestParticipantId
        }
      },
      harness.headers.registeredParticipant
    );

    unsubscribe();

    assert.equal(response.status, 202);
    assert.equal(response.body.outcome, 'accepted');

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 1);

    const appliedEvents = observed.filter((event) => event.eventType === 'powerup_state_applied');
    assert.equal(appliedEvents.length, 1);
    assert.deepEqual(
      [...appliedEvents[0].payload.affectedParticipantIds].sort(),
      [harness.ids.guestParticipantId, harness.ids.registeredParticipantId].sort()
    );
    assert.equal(appliedEvents[0].payload.stateVersion, 1);
  } finally {
    await harness.close();
  }
});
