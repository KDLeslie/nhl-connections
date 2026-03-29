/* Purpose: Verify UC-12 US3 integration behavior for automatic retry, manual retry, retained prior loadout, and lock outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { putPrematchPowerupLoadout } from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('one automatic retry can recover a transient first-attempt save failure', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setPersistenceFailures({
      failuresRemaining: 1
    });

    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.saveStatus, 'confirmed');
    assert.equal(response.body.selectionCount, 1);
  } finally {
    await harness.close();
  }
});

test('manual retry accepts unchanged or edited selections after automatic retry is exhausted', async () => {
  const harness = await createUc12Harness();

  try {
    harness.control.setPersistenceFailures({
      failuresRemaining: 2
    });
    const unresolved = await putPrematchPowerupLoadout(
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
    const unchangedRetry = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    harness.control.setPersistenceFailures({
      failuresRemaining: 2
    });
    const unresolvedEdited = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    harness.control.setPersistenceFailures({
      failuresRemaining: 0
    });
    const editedRetry = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down', 'powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(unresolved.status, 503);
    assert.equal(unresolved.body.saveStatus, 'manual_retry_required');
    assert.equal(unchangedRetry.status, 200);
    assert.equal(unchangedRetry.body.saveStatus, 'confirmed');
    assert.equal(unresolvedEdited.status, 503);
    assert.equal(unresolvedEdited.body.saveStatus, 'manual_retry_required');
    assert.equal(editedRetry.status, 200);
    assert.deepEqual(editedRetry.body.selectedPowerupIds, ['powerup-double-down', 'powerup-shield']);
  } finally {
    await harness.close();
  }
});

test('failed replacement keeps prior confirmed loadout and reports retained match-start outcome after setup lock', async () => {
  const harness = await createUc12Harness();

  try {
    const initialSave = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );

    harness.control.setPersistenceFailures({
      failuresRemaining: 2
    });
    const failedReplacement = await putPrematchPowerupLoadout(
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
    const lockedResponse = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-shield']
      },
      harness.headers.registeredParticipant
    );

    assert.equal(initialSave.status, 200);
    assert.equal(failedReplacement.status, 503);
    assert.equal(failedReplacement.body.currentConfirmedLoadoutRetained, true);
    assert.equal(lockedResponse.status, 409);
    assert.equal(lockedResponse.body.matchStartLoadoutStatus, 'prior_confirmed_retained');
  } finally {
    await harness.close();
  }
});
