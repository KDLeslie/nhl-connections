/* Purpose: Verify UC-14 US2 integration behavior for rejection-without-consumption branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('exhausted and apply-time-invalid rejections preserve inventory and avoid state-version changes', async () => {
  const harness = await createUc13Harness();

  try {
    const noUses = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-empty'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(noUses.status, 409);
    assert.equal(noUses.body.outcome, 'rejected_no_uses');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);

    harness.control.setApplyValidationFailure('powerup-momentum', true);
    const applyTimeRejected = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(applyTimeRejected.status, 422);
    assert.equal(applyTimeRejected.body.outcome, 'rejected_apply_validation');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);

    const inventory = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const momentum = inventory.body.powerups.find((powerup) => powerup.powerupId === 'powerup-momentum');
    assert.equal(momentum.remainingUses, 1);
    assert.equal(momentum.lastOutcome, 'rejected_apply_validation');

    harness.control.setApplyValidationFailure('powerup-momentum', false);
    const consumed = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(consumed.status, 200);
    assert.equal(consumed.body.outcome, 'consumed');
    assert.equal(harness.control.getSnapshot().stateVersion, 1);

    harness.control.setMatchStateAllowsPowerups(false);
    const matchStateBlocked = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-priority-burst'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(matchStateBlocked.status, 409);
    assert.equal(matchStateBlocked.body.outcome, 'rejected_match_state');
    assert.equal(harness.control.getSnapshot().stateVersion, 1);
  } finally {
    await harness.close();
  }
});
