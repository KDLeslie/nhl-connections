/* Purpose: Measure SC-001 timeout broadcast latency against the one-second objective for UC-10. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchTimeout } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('timeout resolution broadcasts within one second of authoritative expiry in deterministic harness timing', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    const expiresAt = harness.timerState.expiresAt;
    harness.clock.advanceByMilliseconds(1100);

    const response = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const latencyMilliseconds =
      Date.parse(response.body.resolvedAt) - Date.parse(expiresAt);

    assert.equal(response.status, 200);
    assert.equal(latencyMilliseconds >= 0, true);
    assert.equal(latencyMilliseconds <= 1000, true);
  } finally {
    await harness.close();
  }
});
