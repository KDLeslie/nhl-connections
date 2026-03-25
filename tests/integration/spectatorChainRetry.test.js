/* Purpose: Verify spectator-chain retry state stops auto-retrying after three failed attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc22Harness } from '../helpers/uc22-test-harness.js';

test('spectator chain retry policy requires manual retry after three failures', async () => {
  const harness = await createUc22Harness();

  try {
    const retryPolicy = harness.context.spectate.services.spectatorChainRetryPolicy;
    assert.equal(retryPolicy.getRetryState(0).allowAutomaticRetry, true);
    assert.equal(retryPolicy.getRetryState(2).allowAutomaticRetry, true);
    assert.equal(retryPolicy.getRetryState(3).allowAutomaticRetry, false);
    assert.equal(retryPolicy.getRetryState(3).retryMode, 'manual_retry_required');
  } finally {
    await harness.close();
  }
});

