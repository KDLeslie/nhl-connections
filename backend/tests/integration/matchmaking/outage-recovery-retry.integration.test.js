/* Purpose: Verify UC-41 outage recovery requires explicit retry and resumes successful matchmaking after restoration. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingRequest,
  postMatchmakingRequest,
  postMatchmakingRetry
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('players can retry an outage-failed request after recovery and get matched', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();
    const failed = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.context.concurrentMatchmaking.controls.setAvailable();
    await postMatchmakingRetry(harness.server.baseUrl, failed.body.requestId, harness.registeredHeaders);
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);

    const status = await getMatchmakingRequest(
      harness.server.baseUrl,
      failed.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(status.body.status, 'matched');
    assert.equal(typeof status.body.matchId, 'string');
  } finally {
    await harness.close();
  }
});
