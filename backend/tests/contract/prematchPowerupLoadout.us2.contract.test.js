/* Purpose: Validate UC-12 US2 contract behavior for over-limit, mode-ineligible, and selection-data-unavailable outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('PUT loadout returns over_limit when the candidate selection exceeds the configured limit', async () => {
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
    assert.equal(response.body.saveStatus, 'rejected_invalid_loadout');
    assert.equal(response.body.reasonCode, 'over_limit');
    assert.equal(response.body.selectionLimit, 2);
    assert.equal(response.body.candidateLoadoutApplied, false);
  } finally {
    await harness.close();
  }
});

test('PUT loadout returns contains_mode_ineligible when validation detects unavailable powerups at confirmation time', async () => {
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
    assert.equal(response.body.saveStatus, 'rejected_invalid_loadout');
    assert.equal(response.body.reasonCode, 'contains_mode_ineligible');
    assert.deepEqual(response.body.invalidPowerupIds, ['powerup-time-warp']);
  } finally {
    await harness.close();
  }
});

test('GET and PUT return selection-data-unavailable semantics when current option data is unavailable', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setSelectionDataState({
      selectionDataState: 'temporarily_unavailable'
    });

    const getResponse = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const putResponse = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(getResponse.status, 503);
    assert.equal(getResponse.body.selectionDataState, 'temporarily_unavailable');
    assert.equal(getResponse.body.confirmationAllowed, false);

    assert.equal(putResponse.status, 503);
    assert.equal(putResponse.body.saveStatus, 'selection_data_unavailable');
    assert.equal(putResponse.body.candidateLoadoutApplied, false);
  } finally {
    await harness.close();
  }
});
