/* Purpose: Verify UC-41 retry endpoint success and gone-window contract semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingRequest,
  postMatchmakingRequest,
  postMatchmakingRetry
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('POST /api/matchmaking/requests/:requestId/retry accepts eligible outage requests', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();
    const failed = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.context.concurrentMatchmaking.controls.setAvailable();

    const retryResponse = await postMatchmakingRetry(
      harness.server.baseUrl,
      failed.body.requestId,
      harness.registeredHeaders
    );
    const refreshed = await getMatchmakingRequest(
      harness.server.baseUrl,
      failed.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(retryResponse.status, 202);
    assert.equal(retryResponse.body.status, 'queued');
    assert.equal(refreshed.body.status, 'queued');
  } finally {
    await harness.close();
  }
});

test('POST /api/matchmaking/requests/:requestId/retry returns 410 after the retry window closes', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();
    const failed = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.context.concurrentMatchmaking.controls.setAvailable();
    harness.clock.advanceByMilliseconds(301000);

    const retryResponse = await postMatchmakingRetry(
      harness.server.baseUrl,
      failed.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(retryResponse.status, 410);
    assert.equal(retryResponse.body.status, 'closed_no_retry');
    assert.equal(retryResponse.body.reason, 'retry_window_missed');
  } finally {
    await harness.close();
  }
});
