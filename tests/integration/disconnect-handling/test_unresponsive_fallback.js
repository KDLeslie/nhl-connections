/* Purpose: Verify AT-46-06 unresponsive fallback timeout resolution. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-06 timeout fallback resolves unresponsive participant without explicit disconnect', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, disconnectDiagnosticsRecorder, timeoutOutcomeResolver } =
      harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    disconnectDetectionService.markUnresponsive({
      match,
      participantId: harness.participantBId
    });

    const outcome = timeoutOutcomeResolver.resolve({ match });
    assert.equal(outcome.outcomeReason, 'unresponsive_timeout');

    const summary = disconnectDiagnosticsRecorder.summarize(harness.matchId);
    assert.equal(summary.unresponsiveFallbackCount, 1);
  } finally {
    await harness.close();
  }
});
