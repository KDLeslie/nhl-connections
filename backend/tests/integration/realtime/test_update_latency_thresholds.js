/* Purpose: Verify UC-40 latency samples can satisfy the SC-001 update-delivery thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('latency samples meet the 95% <=1s and 100% <=3s expectations', async () => {
  const harness = await createRealtimeMatchHarness();
  const service = harness.context.realtimeMatch.services.realtimeMatchService;

  for (let index = 0; index < 20; index += 1) {
    service.recordLatencySample({
      durationMs: index === 19 ? 1800 : 900,
      matchId: harness.matchId
    });
  }

  const samples = service.getMatch(harness.matchId).metrics.latencySamplesMs;
  const within1s = samples.filter((value) => value <= 1000).length;
  const within3s = samples.filter((value) => value <= 3000).length;
  assert.equal((within1s / samples.length) * 100, 95);
  assert.equal((within3s / samples.length) * 100, 100);
});
