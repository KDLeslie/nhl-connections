/* Purpose: Verify UC-41 missed retry windows close the request and require a fresh matchmaking submission. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingRequest,
  postMatchmakingRequest
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('outage-failed requests transition to closed_no_retry after the retry window is missed', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();
    const failed = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.context.concurrentMatchmaking.controls.setAvailable();
    harness.clock.advanceByMilliseconds(301000);

    const status = await getMatchmakingRequest(
      harness.server.baseUrl,
      failed.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(status.body.status, 'closed_no_retry');
    assert.equal(status.body.failureReason, 'retry_window_missed');
  } finally {
    await harness.close();
  }
});
