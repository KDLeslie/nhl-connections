/* Purpose: Verify spectator snapshots still render correctly when only the starting player exists. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getSpectatorChain } from '../../backend/tests/helpers/http.js';
import { createUc22Harness } from '../helpers/uc22-test-harness.js';

test('single-entry spectator chains return the starting player as the full chain', async () => {
  const harness = await createUc22Harness();

  try {
    const response = await getSpectatorChain(harness.app, harness.matchId, harness.spectatorHeaders);
    assert.equal(response.status, 200);
    assert.equal(response.body.entries.length, 1);
    assert.equal(response.body.entries[0].entryIndex, 0);
    assert.equal(response.body.entries[0].playerName, 'Connor McDavid');
    assert.equal(response.body.lastEntryIndex, 0);
  } finally {
    await harness.close();
  }
});

