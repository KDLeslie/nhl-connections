/* Purpose: Verify UC-40 outage recovery summaries measure the 3s and 5s synchronization thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('outage recovery metrics report 95% within 3s and 100% within 5s when compliant', async () => {
  const harness = await createRealtimeMatchHarness();
  for (let index = 0; index < 20; index += 1) {
    harness.context.realtimeMatch.services.realtimeMatchService.recordOutageRecovery({
      durationMs: index === 19 ? 4100 : 2500,
      matchId: harness.matchId
    });
  }

  const summary =
    harness.context.realtimeMatch.services.realtimeMatchService.getReliabilitySummary(
      harness.matchId
    );

  assert.equal(summary.observed.outageRecoveryWithin3SecondsRatePercent, 95);
  assert.equal(summary.observed.outageRecoveryWithin5SecondsRatePercent, 100);
});
