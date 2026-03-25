/* Purpose: Verify UC-40 reliability summaries expose policy values and observed compliance metrics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { getReliabilitySummary } from '../../helpers/http.js';

test('reliability-summary endpoint returns fixed policy and observed metrics', async () => {
  const harness = await createRealtimeMatchHarness();
  harness.context.realtimeMatch.services.realtimeMatchService.recordDegradedRecovery({
    durationMs: 8000,
    matchId: harness.matchId
  });
  harness.context.realtimeMatch.services.realtimeMatchService.recordOutageRecovery({
    durationMs: 2400,
    matchId: harness.matchId
  });

  const response = await getReliabilitySummary(
    harness.app,
    harness.matchId,
    harness.headers.admin()
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.policy.degradationWindowMinutes, 5);
  assert.equal(response.body.policy.resyncTargetSeconds, 10);
  assert.equal(response.body.policy.requiredComplianceRatePercent, 95);
  assert.equal(response.body.policy.requiredAuthoritativeConsistencyPercent, 100);
  assert.equal(response.body.observed.resyncWithinTargetRatePercent, 100);
  assert.equal(response.body.observed.outageRecoveryWithin3SecondsRatePercent, 100);
  assert.equal(response.body.policyCompliant, true);
});
