/* Purpose: Validate UC-14 US3 contract behavior for rollback recovery outcomes, live events, and exact-once replay semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('rolled_back_after_failure response includes unchanged inventory and emits rollback realtime payload', async () => {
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
    assert.equal(response.body.powerupId, 'powerup-momentum');
    assert.equal(response.body.recoveryAction, 'rollback_effect');
    assert.equal(response.body.remainingUsesCurrent, 1);

    const rollbackEvent = harness.control
      .getGatewayEvents()
      .find((event) => event.eventType === 'powerup_consumption_rolled_back');
    assert.equal(Boolean(rollbackEvent), true);
    assert.equal(rollbackEvent.payload.recoveryAction, 'rollback_effect');
    assert.equal(rollbackEvent.payload.remainingUsesCurrent, 1);

    const incidents = harness.control.getRecoveryIncidents();
    assert.equal(incidents.length, 1);
    assert.equal(incidents[0].incidentLifecycleState, 'alert_dispatched');

    const alerts = harness.control.getOperatorAlerts();
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].status, 'dispatched');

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

test('duplicate activationRequestId replay reuses the original consumed outcome without a second decrement', async () => {
  const harness = await createUc13Harness();

  try {
    const activationRequestId = 'activation-uc14-idempotent-1';
    const first = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId,
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    const second = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId,
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.deepEqual(second.body, first.body);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 0);

    const logs = harness.control.getMatchLogEntries();
    assert.equal(logs.length, 1);
  } finally {
    await harness.close();
  }
});
