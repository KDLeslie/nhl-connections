/* Purpose: Verify UC-14 US3 integration behavior for rollback recovery and operator alert dispatch. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('post-apply failure rolls back effect, keeps inventory unchanged, records one incident, and dispatches one operator alert', async () => {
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
    assert.equal(response.body.remainingUsesCurrent, 1);

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 1);
    assert.equal(snapshot.state.lastPowerupActivation.status, 'rolled_back_after_failure');

    const incidents = harness.control.getRecoveryIncidents();
    assert.equal(incidents.length, 1);
    assert.equal(incidents[0].failureStage, 'post_effect_pre_decrement');
    assert.equal(incidents[0].recoveryAction, 'rollback_effect');

    const alerts = harness.control.getOperatorAlerts();
    assert.equal(alerts.length, 1);
    assert.match(alerts[0].message, /rolled back/i);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 1);

    const rollbackEvents = harness.control
      .getGatewayEvents()
      .filter((event) => event.eventType === 'powerup_consumption_rolled_back');
    assert.equal(rollbackEvents.length, 1);
    assert.equal(rollbackEvents[0].payload.stateVersion, 1);
  } finally {
    await harness.close();
  }
});
