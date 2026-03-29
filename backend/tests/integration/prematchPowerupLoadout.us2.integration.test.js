/* Purpose: Verify UC-12 US2 integration behavior for over-limit correction and confirmation-time eligibility changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { putPrematchPowerupLoadout } from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('over-limit save attempts are rejected and corrected loadouts can then be confirmed', async () => {
  const harness = await createUc12Harness();

  try {
    const rejected = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down', 'powerup-shield', 'powerup-time-warp']
      },
      harness.headers.registeredParticipant
    );
    const corrected = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down', 'powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(rejected.status, 422);
    assert.equal(rejected.body.reasonCode, 'over_limit');
    assert.equal(corrected.status, 200);
    assert.equal(corrected.body.saveStatus, 'confirmed');
    assert.equal(corrected.body.selectionCount, 2);
  } finally {
    await harness.close();
  }
});

test('confirmation-time validation catches options that become mode-ineligible after initial display', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setOptionAvailability({
      availabilityState: 'mode_ineligible',
      powerupId: 'powerup-double-down',
      unavailabilityReason: 'Double Down is unavailable in the current mode.'
    });

    const rejected = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );
    const corrected = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(rejected.status, 422);
    assert.equal(rejected.body.reasonCode, 'contains_mode_ineligible');
    assert.deepEqual(rejected.body.invalidPowerupIds, ['powerup-double-down']);
    assert.equal(corrected.status, 200);
    assert.deepEqual(corrected.body.selectedPowerupIds, ['powerup-shield']);
  } finally {
    await harness.close();
  }
});
