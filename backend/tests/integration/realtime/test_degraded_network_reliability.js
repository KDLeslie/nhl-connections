/* Purpose: Verify UC-40 degraded-network recovery metrics preserve a single authoritative state and meet policy thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('degraded-network recovery stays within the 10-second resync target for compliant sessions', async () => {
  const harness = await createRealtimeMatchHarness();
  harness.context.realtimeMatch.services.realtimeMatchService.recordDegradedRecovery({
    durationMs: 9200,
    intervalMinutes: 5,
    matchId: harness.matchId
  });

  const summary =
    harness.context.realtimeMatch.services.realtimeMatchService.getReliabilitySummary(
      harness.matchId
    );

  assert.equal(summary.observed.resyncWithinTargetRatePercent, 100);
  assert.equal(summary.observed.authoritativeConsistencyRatePercent, 100);
  assert.equal(summary.policyCompliant, true);
});
