/* Purpose: Automate AT-14 acceptance scenarios for UC-14 consumed, rejected, and rollback-recovery powerup outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('AT-14-01 successful use applies effect and decrements inventory exactly once', async () => {
  const harness = await createUc13Harness();

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId: 'at14-01-activation',
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, 'consumed');
    assert.equal(response.body.remainingUsesAfter, 0);

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 1);

    const logs = harness.control.getMatchLogEntries();
    assert.equal(logs.length, 1);
    assert.equal(logs[0].matchPowerupLogEntryId, response.body.matchLogEntryId);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 0);
    assert.equal(momentum.lastOutcome, 'consumed');
  } finally {
    await harness.close();
  }
});

test('AT-14-02 rejects activation when powerup is exhausted', async () => {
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
    assert.equal(response.body.remainingUsesCurrent, 0);

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 0);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const empty = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-empty');
    assert.equal(empty.remainingUses, 0);
    assert.equal(empty.lastOutcome, 'rejected_no_uses');
  } finally {
    await harness.close();
  }
});

test('AT-14-03 handles inventory update failure after effect application via rollback recovery', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.setPostApplyFailure('powerup-momentum', true);

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rolled_back_after_failure');
    assert.equal(response.body.recoveryAction, 'rollback_effect');
    assert.equal(response.body.remainingUsesCurrent, 1);

    const incidents = harness.control.getRecoveryIncidents();
    assert.equal(incidents.length, 1);
    const alerts = harness.control.getOperatorAlerts();
    assert.equal(alerts.length, 1);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 1);
    assert.equal(momentum.lastOutcome, 'rolled_back_after_failure');
  } finally {
    await harness.close();
  }
});

test('AT-14-04 apply-time validation failure does not consume powerup', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.setApplyValidationFailure('powerup-momentum', true);

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.outcome, 'rejected_apply_validation');
    assert.equal(response.body.remainingUsesCurrent, 1);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 1);
    assert.equal(momentum.lastOutcome, 'rejected_apply_validation');

    assert.equal(harness.control.getMatchLogEntries().length, 0);
  } finally {
    await harness.close();
  }
});
