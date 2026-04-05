/* Purpose: Verify AT-46-02 turn timer continues during disconnect and enforces loss. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-02 timer continues and disconnected turn owner can lose a turn', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, turnTimerAuthorityService } =
      harness.context.disconnectHandling.services;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );
    match.state.timerRemainingMs = 1500;
    match.state.turnOwnerParticipantId = harness.participantBId;

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const firstTick = turnTimerAuthorityService.applyTimerTick({
      match,
      elapsedMs: 500
    });
    assert.equal(firstTick.timerRemainingMs, 1000);
    assert.equal(firstTick.turnExpired, false);

    const finalTick = turnTimerAuthorityService.applyTimerTick({
      match,
      elapsedMs: 1000
    });
    assert.equal(finalTick.turnExpired, true);
    assert.equal(finalTick.turnLostParticipantId, harness.participantBId);
    assert.equal(match.state.turnOwnerParticipantId, harness.participantAId);
  } finally {
    await harness.close();
  }
});
