/* Purpose: Verify UC-12 US1 integration flow for valid, empty, replacement, match-start assignment, and access semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('valid save and replacement save produce one latest confirmed match-start loadout assignment', async () => {
  const harness = await createUc12Harness();

  try {
    const firstSave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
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

    harness.control.setSetupWindowState({
      setupWindowState: 'locked'
    });
    const matchStartRecord = harness.control.recordMatchStartLoadout();
    const snapshot = harness.context.prematch.services.prematchPowerupLoadoutService.getDebugSnapshot({
      matchId: harness.ids.matchId,
      participantId: harness.ids.registeredParticipantId
    });

    assert.equal(firstSave.status, 200);
    assert.equal(replacementSave.status, 200);
    assert.equal(replacementSave.body.replacedPreviousLoadout, true);
    assert.deepEqual(snapshot.currentConfirmedLoadout.selectedPowerupIds, ['powerup-shield']);
    assert.equal(matchStartRecord.startingLoadoutStatus, 'latest_confirmed');
    assert.equal(matchStartRecord.appliedLoadoutId, snapshot.currentConfirmedLoadout.loadoutId);
  } finally {
    await harness.close();
  }
});

test('intentional empty loadout can be confirmed and remains distinct from default no-loadout assignment', async () => {
  const harness = await createUc12Harness();

  try {
    const emptySave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: []
      },
      harness.headers.registeredParticipant
    );
    const savedSelection = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const noSaveHarness = await createUc12Harness();

    try {
      noSaveHarness.control.setSetupWindowState({
        setupWindowState: 'locked'
      });
      const noLoadoutRecord = noSaveHarness.control.recordMatchStartLoadout();

      assert.equal(emptySave.status, 200);
      assert.equal(emptySave.body.isIntentionalEmpty, true);
      assert.equal(savedSelection.body.currentConfirmedLoadout.isIntentionalEmpty, true);
      assert.equal(noLoadoutRecord.startingLoadoutStatus, 'no_loadout');
      assert.equal(noLoadoutRecord.appliedLoadoutId, null);
    } finally {
      await noSaveHarness.close();
    }
  } finally {
    await harness.close();
  }
});

test('registered and guest participants can access their own setup while admin, non-participant, and inactive callers are denied', async () => {
  const harness = await createUc12Harness();

  try {
    const registeredAllowed = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const guestAllowed = await getPrematchPowerupSelection(
      harness.app,
      harness.ids.matchId,
      harness.headers.guestParticipant
    );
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

    assert.equal(registeredAllowed.status, 200);
    assert.equal(guestAllowed.status, 200);
    assert.equal(adminDenied.status, 403);
    assert.equal(nonParticipantDenied.status, 403);
    assert.equal(inactiveDenied.status, 401);
  } finally {
    await harness.close();
  }
});
