/* Purpose: Verify long spectator chains stay complete and ordered beyond the 50-entry threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getSpectatorChain } from '../../backend/tests/helpers/http.js';
import { createUc22Harness } from '../helpers/uc22-test-harness.js';

test('spectator chain snapshots preserve all entries when the chain exceeds fifty players', async () => {
  const chainPlayerIds = ['8478402', ...Array.from({ length: 50 }, (_, index) => `player-${index + 1}`)];
  const harness = await createUc22Harness({
    chainPlayerIds
  });

  try {
    const response = await getSpectatorChain(harness.app, harness.matchId, harness.spectatorHeaders);
    assert.equal(response.status, 200);
    assert.equal(response.body.entries.length, 51);
    assert.equal(response.body.lastEntryIndex, 50);
    assert.equal(response.body.entries[0].entryIndex, 0);
    assert.equal(response.body.entries.at(-1).entryIndex, 50);
  } finally {
    await harness.close();
  }
});

