/* Purpose: Verify UC-41 queued-request reconnect behavior restores state within 60 seconds and closes after timeout. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('disconnect and reconnect outcomes are deterministic around the 60-second boundary', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const queued = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    const service = harness.context.concurrentMatchmaking.services.concurrentMatchmakingService;

    service.disconnectRequest(queued.body.requestId);
    harness.clock.advanceByMilliseconds(30000);
    const restored = service.reconnectRequest(queued.body.requestId);
    assert.equal(restored.status, 'queued');

    service.disconnectRequest(queued.body.requestId);
    harness.clock.advanceByMilliseconds(61000);
    const closed = service.reconnectRequest(queued.body.requestId);
    assert.equal(closed.status, 'closed_no_retry');
    assert.equal(closed.failureReason, 'disconnect_timeout');
  } finally {
    await harness.close();
  }
});
