/* Purpose: Validate UC-14 US2 contract behavior for exhausted and apply-time validation rejections with unchanged inventory. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('activation returns rejected_no_uses when the selected powerup is exhausted and inventory remains unchanged', async () => {
  const harness = await createUc13Harness();

  try {
    const before = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-empty'
      },
      harness.headers.registeredParticipant
    );

    const after = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_no_uses');
    assert.equal(response.body.powerupId, 'powerup-empty');
    assert.equal(response.body.remainingUsesCurrent, 0);
    assert.match(response.body.message, /no use was consumed/i);

    const beforeEmpty = before.body.powerups.find((powerup) => powerup.powerupId === 'powerup-empty');
    const afterEmpty = after.body.powerups.find((powerup) => powerup.powerupId === 'powerup-empty');
    assert.equal(beforeEmpty.remainingUses, 0);
    assert.equal(afterEmpty.remainingUses, 0);
    assert.equal(afterEmpty.lastOutcome, 'rejected_no_uses');

    const rejectionEvent = harness.control
      .getGatewayEvents()
      .find((event) => event.eventType === 'powerup_activation_rejected');
    assert.equal(Boolean(rejectionEvent), true);
    assert.deepEqual(rejectionEvent.payload.recipientParticipantIds, [harness.ids.registeredParticipantId]);
  } finally {
    await harness.close();
  }
});

test('activation returns rejected_apply_validation when apply-time validation fails and inventory remains unchanged', async () => {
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
    assert.equal(response.body.powerupId, 'powerup-momentum');
    assert.equal(response.body.remainingUsesCurrent, 1);
    assert.match(response.body.message, /validation failed/i);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 1);
    assert.equal(momentum.lastOutcome, 'rejected_apply_validation');

    const stateAppliedEvents = harness.control
      .getGatewayEvents()
      .filter((event) => event.eventType === 'powerup_state_applied');
    assert.equal(stateAppliedEvents.length, 0);
  } finally {
    await harness.close();
  }
});
