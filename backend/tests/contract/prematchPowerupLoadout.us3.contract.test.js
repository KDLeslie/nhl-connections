/* Purpose: Validate UC-12 US3 contract behavior for manual-retry-required and setup-window-locked save outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { putPrematchPowerupLoadout } from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('PUT loadout returns manual_retry_required after one automatic retry when transient persistence failure remains unresolved', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setPersistenceFailures({
      failuresRemaining: 2
    });

    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.saveStatus, 'manual_retry_required');
    assert.equal(response.body.automaticRetryCount, 1);
    assert.equal(response.body.nextStep, 'retry_manually');
    assert.equal(response.body.manualRetryAcceptsEditedSelection, true);
    assert.equal(response.body.candidateLoadoutApplied, false);
  } finally {
    await harness.close();
  }
});

test('PUT loadout returns setup_window_locked when setup is no longer open for save/retry', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setSetupWindowState({
      setupWindowState: 'locked'
    });

    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.saveStatus, 'setup_window_locked');
    assert.equal(response.body.candidateLoadoutApplied, false);
    assert.equal(response.body.nextStep, 'proceed_to_match_state');
    assert.equal(response.body.matchStartLoadoutStatus, 'no_loadout');
  } finally {
    await harness.close();
  }
});
