/* Purpose: Verify UC-41 recovery events include the required retry-prompt payload fields after service restoration. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('service recovery publishes retry-prompt events with the required payload fields', async () => {
  const harness = await createMatchmakingHarness();

  try {
    harness.context.concurrentMatchmaking.controls.setUnavailable();
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.context.concurrentMatchmaking.controls.setAvailable();

    const events = harness.context.concurrentMatchmaking.services.concurrentMatchmakingService.getRetryEventStream(
      'account:account-matchmaking-player'
    );
    const retryPrompt = events.find((event) => event.eventType === 'matchmaking_retry_prompt');

    assert.ok(retryPrompt);
    assert.equal(retryPrompt.payload.serviceRestored, true);
    assert.equal(retryPrompt.payload.requiredAction, 'retry_matchmaking');
    assert.equal(retryPrompt.payload.priorRequestEligibility, 'eligible_for_retry');
    assert.equal(typeof retryPrompt.payload.requestId, 'string');
  } finally {
    await harness.close();
  }
});
