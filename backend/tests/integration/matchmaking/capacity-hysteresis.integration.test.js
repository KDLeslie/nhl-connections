/* Purpose: Verify UC-41 capacity-mode entry and exit obey the documented hysteresis windows. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('capacity mode enters at two >=85% samples and exits after two <70% samples', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const service = harness.context.concurrentMatchmaking.services.concurrentMatchmakingService;

    service.recordUtilization(85);
    assert.equal(service.getAvailabilityState().mode, 'available');
    service.recordUtilization(90);
    assert.equal(service.getAvailabilityState().mode, 'capacity_controlled');
    service.recordUtilization(69);
    assert.equal(service.getAvailabilityState().mode, 'capacity_controlled');
    service.recordUtilization(60);
    assert.equal(service.getAvailabilityState().mode, 'available');
  } finally {
    await harness.close();
  }
});
