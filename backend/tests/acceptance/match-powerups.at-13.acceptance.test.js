/* Purpose: Automate AT-13 acceptance scenarios for UC-13 in-match powerup activation, rejection, and reconnect behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupResync
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('AT-13-01 activates a valid powerup and applies authoritative effect state', async () => {
  const harness = await createUc13Harness();

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, 'consumed');
    assert.equal(harness.control.getSnapshot().stateVersion, 1);

    const appliedEvent = harness.control
      .getGatewayEvents()
      .find((event) => event.eventType === 'powerup_state_applied');
    assert.equal(Boolean(appliedEvent), true);
  } finally {
    await harness.close();
  }
});

test('AT-13-02 rejects activation when no uses remain', async () => {
  const harness = await createUc13Harness();

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-empty'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_no_uses');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);
  } finally {
    await harness.close();
  }
});

test('AT-13-03 rejects activation outside the timing window', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.setTurnOwner(harness.ids.guestParticipantId);

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_timing');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);
  } finally {
    await harness.close();
  }
});

test('AT-13-04 rejects invalid target submissions', async () => {
  const harness = await createUc13Harness();

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: 'participant-not-in-match'
        }
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.outcome, 'rejected_target');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);
  } finally {
    await harness.close();
  }
});

test('AT-13-05 reconnecting client receives latest authoritative snapshot after missing a live update', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.markGuestDisconnected();

    const accepted = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    const resync = await postMatchPowerupResync(
      harness.app,
      harness.ids.matchId,
      {},
      harness.headers.guestParticipant
    );

    assert.equal(accepted.status, 200);
    assert.equal(resync.status, 200);
    assert.equal(resync.body.stateVersion, 1);
    assert.equal(resync.body.includesMissedEventReplay, false);
  } finally {
    await harness.close();
  }
});
