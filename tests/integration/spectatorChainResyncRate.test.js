/* Purpose: Verify repeated spectator-chain resync attempts consistently restore authoritative snapshots. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc22Harness } from '../helpers/uc22-test-harness.js';

test('spectator chain resync succeeds across repeated attempts', async () => {
  const harness = await createUc22Harness();

  try {
    let successCount = 0;

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const replayEvent =
        harness.context.spectate.services.spectatorChainResyncService.requestAuthoritativeResync({
          matchId: harness.matchId,
          reason: `resync-${attempt}`
        });

      if (replayEvent.eventType === 'chain.snapshot') {
        successCount += 1;
      }
    }

    assert.equal(successCount, 10);
    assert.equal(
      harness.context.spectate.services.spectatorChainMetrics.listResyncRecords().length,
      10
    );
  } finally {
    await harness.close();
  }
});
