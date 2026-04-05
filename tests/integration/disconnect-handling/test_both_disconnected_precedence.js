/* Purpose: Verify both-disconnected timer precedence for timeout outcome. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('both disconnected resolves loss by first timer expiry (turn owner)', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, timeoutOutcomeResolver } =
      harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );
    match.state.turnOwnerParticipantId = harness.participantBId;

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantAId
    });
    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const outcome = timeoutOutcomeResolver.resolve({ match });
    assert.equal(outcome.outcomeReason, 'both_disconnected_first_timer_expired');
    assert.equal(outcome.losingParticipantId, harness.participantBId);
  } finally {
    await harness.close();
  }
});
