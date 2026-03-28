/* Purpose: Validate UC-12 US1 contract behavior for selection-state retrieval and valid/empty/replacement loadout saves. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('GET /api/matches/:matchId/pre-match/powerups returns participant-scoped selection state for registered and guest actors', async () => {
  const harness = await createUc12Harness();

  try {
    const registeredResponse = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const guestResponse = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.guestParticipant
    );

    for (const response of [registeredResponse, guestResponse]) {
      assert.equal(response.status, 200);
      assert.equal(response.body.matchId, harness.ids.matchId);
      assert.equal(response.body.selectionDataState, 'available');
      assert.equal(response.body.defaultAtMatchStartIfUnconfirmed, 'no_powerups');
      assert.equal(Array.isArray(response.body.powerupOptions), true);
      assert.equal(response.body.powerupOptions.length >= 2, true);
    }
  } finally {
    await harness.close();
  }
});

test('PUT /api/matches/:matchId/pre-match/powerups/loadout confirms valid, intentional-empty, and replacement saves', async () => {
  const harness = await createUc12Harness();

  try {
    const validSave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );
    const emptySave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: []
      },
      harness.headers.registeredParticipant
    );
    const replacementSave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(validSave.status, 200);
    assert.equal(validSave.body.saveStatus, 'confirmed');
    assert.equal(validSave.body.selectionCount, 1);
    assert.equal(validSave.body.isIntentionalEmpty, false);

    assert.equal(emptySave.status, 200);
    assert.equal(emptySave.body.saveStatus, 'confirmed');
    assert.equal(emptySave.body.selectionCount, 0);
    assert.equal(emptySave.body.isIntentionalEmpty, true);

    assert.equal(replacementSave.status, 200);
    assert.equal(replacementSave.body.saveStatus, 'confirmed');
    assert.equal(replacementSave.body.replacedPreviousLoadout, true);
    assert.deepEqual(replacementSave.body.selectedPowerupIds, ['powerup-shield']);
  } finally {
    await harness.close();
  }
});

test('pre-match powerup routes deny admin, non-participant, inactive-session, and unauthenticated access', async () => {
  const harness = await createUc12Harness();

  try {
    const adminDenied = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.admin
    );
    const nonParticipantDenied = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.nonParticipant
    );
    const inactiveDenied = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.inactiveRegistered
    );
    const unauthenticatedDenied = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId
    );

    assert.equal(adminDenied.status, 403);
    assert.equal(nonParticipantDenied.status, 403);
    assert.equal(inactiveDenied.status, 401);
    assert.equal(unauthenticatedDenied.status, 401);
  } finally {
    await harness.close();
  }
});
