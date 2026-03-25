/* Purpose: Verify UC-41 policy-profile contract exposes the documented envelope, hysteresis, queue, and retry policy. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchmakingPolicyProfile } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('GET /api/matchmaking/policy-profile returns the documented policy profile for admins', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const response = await getMatchmakingPolicyProfile(harness.server.baseUrl, harness.adminHeaders);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.operationalEnvelope, {
      maxConcurrentActiveMatches: 100,
      maxSimultaneousRequests: 100
    });
    assert.equal(response.body.capacityPolicy.entryUtilizationPercent, 85);
    assert.equal(response.body.capacityPolicy.exitUtilizationPercent, 70);
    assert.equal(response.body.queuePolicy.order, 'fifo');
    assert.equal(
      response.body.queuePolicy.sameCycleBoundaryPrecedence,
      'assignment_if_selected_before_expiry_evaluation'
    );
    assert.equal(response.body.recoveryPolicy.retryWindowSeconds, 300);
  } finally {
    await harness.close();
  }
});
