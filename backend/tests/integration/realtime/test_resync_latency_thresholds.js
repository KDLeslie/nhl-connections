/* Purpose: Verify UC-40 reconnect resync timing can satisfy the SC-003 recovery threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('resync timing samples can meet the 95% <=5s target', async () => {
  const harness = await createRealtimeMatchHarness();
  const service = harness.context.realtimeMatch.services.realtimeMatchService;

  for (let index = 0; index < 20; index += 1) {
    service.recordDegradedRecovery({
      durationMs: index === 19 ? 7000 : 4200,
      matchId: harness.matchId
    });
  }

  const summary = service.getReliabilitySummary(harness.matchId);
  assert.equal(summary.observed.resyncWithinTargetRatePercent, 95);
});
