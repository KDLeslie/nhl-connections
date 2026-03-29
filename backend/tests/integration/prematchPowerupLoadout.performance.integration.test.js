/* Purpose: Validate UC-12 save-confirmation latency evidence for the 2-second target under normal conditions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { putPrematchPowerupLoadout } from '../helpers/http.js';
import { createUc12Harness } from '../helpers/uc12-prematch-harness.js';

test('pre-match confirmed save returns clear confirmation within 2 seconds', async () => {
  const harness = await createUc12Harness();

  try {
    const startedAt = Date.now();
    const response = await putPrematchPowerupLoadout(
      harness.app,
      harness.ids.matchId,
      {
        selectedPowerupIds: ['powerup-double-down']
      },
      harness.headers.registeredParticipant
    );
    const elapsedMs = Date.now() - startedAt;

    assert.equal(response.status, 200);
    assert.equal(response.body.saveStatus, 'confirmed');
    assert.equal(typeof response.body.confirmationMessage, 'string');
    assert.equal(elapsedMs < 2000, true);
  } finally {
    await harness.close();
  }
});
