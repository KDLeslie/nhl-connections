/* Purpose: Verify FR-007 final-result dissemination latency <= 2000ms. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('FR-007 timeout result delivery stays within 2000ms deadline', async () => {
  const harness = await createUc46Harness();
  try {
    const { timeoutOutcomeResolver, timeoutResultDeliveryService } =
      harness.context.disconnectHandling.services;
    const { timeoutOutcomeGateway } = harness.context.disconnectHandling.realtime;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    const outcome = timeoutOutcomeResolver.resolve({ match });
    timeoutResultDeliveryService.deliverOutcome({ match, outcome });

    const events = timeoutOutcomeGateway.listPublishedEvents(harness.matchId);
    assert.equal(events.length > 0, true);
    for (const event of events) {
      assert.equal(event.payload.deliveryLatencyMs <= 2000, true);
    }
  } finally {
    await harness.close();
  }
});
