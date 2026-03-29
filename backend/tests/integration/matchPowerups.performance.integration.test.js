/* Purpose: Measure UC-14 consumed-event latency envelopes against the 2s/5s propagation targets. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('at least 95% of consumed events dispatch within 2s and 100% within 5s under deterministic in-memory conditions', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.addRegisteredPowerup({
      displayName: 'Latency Probe',
      effectSummary: 'Latency probe activation used for performance measurements.',
      powerupId: 'powerup-latency-probe',
      remainingUses: 40,
      requiresTarget: false
    });

    const latenciesMs = [];
    const activationAttempts = 20;
    for (let index = 0; index < activationAttempts; index += 1) {
      const startedAt = new Date(harness.context.matchPowerup.clock.now()).getTime();
      const response = await postMatchPowerupActivation(
        harness.app,
        harness.ids.matchId,
        {
          powerupId: 'powerup-latency-probe'
        },
        harness.headers.registeredParticipant
      );
      assert.equal(response.status, 200);
      assert.equal(response.body.outcome, 'consumed');

      const latestEvent = harness.control.getGatewayEvents().at(-1);
      assert.equal(latestEvent.eventType, 'powerup_consumed');
      const dispatchedAt = new Date(latestEvent.payload.dispatchedAt).getTime();
      latenciesMs.push(dispatchedAt - startedAt);
    }

    const withinTwoSeconds = latenciesMs.filter((latency) => latency <= 2000).length;
    const withinFiveSeconds = latenciesMs.filter((latency) => latency <= 5000).length;

    assert.equal(withinTwoSeconds / activationAttempts >= 0.95, true);
    assert.equal(withinFiveSeconds, activationAttempts);
  } finally {
    await harness.close();
  }
});
