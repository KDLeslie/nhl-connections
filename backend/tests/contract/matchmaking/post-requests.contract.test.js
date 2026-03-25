/* Purpose: Verify UC-41 request-submission contract semantics for active duplicates, guests, and outage failures. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('POST /api/matchmaking/requests returns the canonical active request for a duplicate submission', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const first = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    const duplicate = await postMatchmakingRequest(
      harness.server.baseUrl,
      {},
      harness.registeredHeaders
    );

    assert.equal(first.status, 202);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.requestId, first.body.requestId);
    assert.equal(duplicate.body.status, 'queued');
  } finally {
    await harness.close();
  }
});

test('POST /api/matchmaking/requests accepts guest-user sessions', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const response = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.guestHeaders);

    assert.equal(response.status, 202);
    assert.equal(response.body.status, 'queued');
    assert.equal(typeof response.body.requestId, 'string');
  } finally {
    await harness.close();
  }
});

test('POST /api/matchmaking/requests returns the documented outage payload when matchmaking is unavailable', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();

    const response = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);

    assert.equal(response.status, 503);
    assert.equal(response.body.status, 'failed');
    assert.equal(response.body.reason, 'matchmaking_temporarily_unavailable');
    assert.equal(response.body.retryRequired, true);
    assert.equal(response.body.retryWindowSeconds, 300);
  } finally {
    await harness.close();
  }
});
