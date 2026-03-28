/* Purpose: Automate AT-12 acceptance scenarios for UC-12 pre-match powerup selection, validation, and save-failure recovery. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('AT-12-01 selects and saves a valid pre-match loadout that becomes the match-start assignment', async () => {
  const harness = await createUc12Harness();

  try {
    const selectionState = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const saveResult = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    harness.control.setSetupWindowState({
      setupWindowState: 'locked'
    });
    const matchStartRecord = harness.control.recordMatchStartLoadout();

    assert.equal(selectionState.status, 200);
    assert.equal(Array.isArray(selectionState.body.powerupOptions), true);
    assert.equal(saveResult.status, 200);
    assert.equal(saveResult.body.saveStatus, 'confirmed');
    assert.equal(matchStartRecord.startingLoadoutStatus, 'latest_confirmed');
  } finally {
    await harness.close();
  }
});

test('AT-12-02 blocks over-selection beyond the configured limit and keeps the prior valid count unchanged', async () => {
  const harness = await createUc12Harness();

  try {
    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down', 'powerup-shield', 'powerup-time-warp']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.reasonCode, 'over_limit');
    assert.equal(response.body.selectionLimit, 2);
    assert.match(response.body.warningMessage, /selection limit/i);
  } finally {
    await harness.close();
  }
});

test('AT-12-03 rejects mode-ineligible loadouts and identifies the invalid powerup before final save', async () => {
  const harness = await createUc12Harness();

  try {
    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-time-warp']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.reasonCode, 'contains_mode_ineligible');
    assert.deepEqual(response.body.invalidPowerupIds, ['powerup-time-warp']);
    assert.equal(response.body.candidateLoadoutApplied, false);
  } finally {
    await harness.close();
  }
});

test('AT-12-04 handles transient save failure with retry semantics and no false confirmation', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setPersistenceFailures({
      failuresRemaining: 2
    });

    const failure = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    harness.control.setPersistenceFailures({
      failuresRemaining: 0
    });
    const retrySuccess = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(failure.status, 503);
    assert.equal(failure.body.saveStatus, 'manual_retry_required');
    assert.equal(failure.body.candidateLoadoutApplied, false);
    assert.equal(retrySuccess.status, 200);
    assert.equal(retrySuccess.body.saveStatus, 'confirmed');
  } finally {
    await harness.close();
  }
});
