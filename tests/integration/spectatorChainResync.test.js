/* Purpose: Verify out-of-order spectator updates trigger resync and restore the authoritative snapshot. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSpectatorChainOrdering } from '../../backend/src/services/spectatorChainOrdering.js';
import { getSpectatorChain } from '../../backend/tests/helpers/http.js';
import { createUc22Harness } from '../helpers/uc22-test-harness.js';

test('out-of-order update detection requests a resync and restores the exact authoritative chain', async () => {
  const harness = await createUc22Harness({
    chainPlayerIds: ['8478402', '8477934', '8475786']
  });
  const ordering = createSpectatorChainOrdering();

  try {
    const initialSnapshot = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    const currentEntries = initialSnapshot.body.entries.slice(0, 1);
    const latestEntry = initialSnapshot.body.entries[2];

    const orderingResult = ordering.applyUpdate({
      currentEntries,
      entry: latestEntry
    });
    assert.equal(orderingResult.shouldResync, true);

    const replayEvent = harness.context.spectate.services.spectatorChainResyncService.requestAuthoritativeResync({
      matchId: harness.matchId,
      reason: 'out_of_order_update'
    });
    assert.equal(replayEvent.eventType, 'chain.snapshot');
    assert.equal(replayEvent.payload.entries.length, 3);
    assert.deepEqual(
      replayEvent.payload.entries.map((entry) => entry.playerName),
      ['Connor McDavid', 'Leon Draisaitl', 'Zach Hyman']
    );
  } finally {
    await harness.close();
  }
});
