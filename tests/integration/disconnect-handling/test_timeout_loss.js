/* Purpose: Verify AT-46-05 timeout loss occurs when reconnect does not happen. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-05 timeout loss applies to disconnected participant', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, timeoutOutcomeResolver } =
      harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const outcome = timeoutOutcomeResolver.resolve({ match });
    assert.equal(outcome.outcomeReason, 'disconnect_timeout');
    assert.equal(outcome.losingParticipantId, harness.participantBId);
    assert.equal(match.status, 'completed');
  } finally {
    await harness.close();
  }
});
