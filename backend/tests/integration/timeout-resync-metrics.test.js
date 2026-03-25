/* Purpose: Measure SC-004 timer resync timing so clients converge to authoritative timeout state within target windows. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTimeoutResync } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('resync snapshot timestamps stay within two seconds of server clock progression in deterministic replay', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 3000
  });

  try {
    const first = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    harness.clock.advanceByMilliseconds(900);

    const second = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const driftMilliseconds = Math.abs(
      Date.parse(second.body.serverTimestamp) - harness.clock.now().getTime()
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(second.body.version, first.body.version + 1);
    assert.equal(driftMilliseconds <= 2000, true);
  } finally {
    await harness.close();
  }
});
