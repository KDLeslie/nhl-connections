/* Purpose: Verify AT-46-01 disconnect detection keeps match stable. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-01 disconnect detection keeps match stable for remaining players', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService } = harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const state = disconnectDetectionService.getParticipantState({
      matchId: harness.matchId,
      participantId: harness.participantBId
    });

    assert.equal(state.connectionState, 'disconnected');
    assert.notEqual(match.state.phase, 'completed');
  } finally {
    await harness.close();
  }
});
