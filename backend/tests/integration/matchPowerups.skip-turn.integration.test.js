/* Purpose: Verify that consuming the private-lobby skip powerup advances authoritative turn ownership. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('skip powerup consumption advances the turn in match runtime and publishes turn updates', async () => {
  const registeredParticipantId = 'account:account-uc13-registered';
  const guestParticipantId = 'guest:guest-uc13';
  const harness = await createUc13Harness({
    guestMatchParticipantId: guestParticipantId,
    registeredMatchParticipantId: registeredParticipantId,
    runtimeMatchMode: 'private_lobby',
    runtimeSelectedPowerupIdsByParticipant: {
      [registeredParticipantId]: ['skip']
    },
    seedPowerupRuntime: false
  });

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'skip'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, 'consumed');
    assert.equal(response.body.powerupId, 'skip');
    assert.equal(response.body.remainingUsesAfter, 0);

    const authoritativeMatch = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.ids.matchId
    );
    assert.equal(authoritativeMatch.activeTurnParticipantId, guestParticipantId);
    assert.equal(authoritativeMatch.turnId, 'turn-2');
    assert.equal(authoritativeMatch.turnSequence, 2);

    const powerupSnapshot = harness.control.getSnapshot();
    assert.equal(powerupSnapshot.currentTurnOwnerParticipantId, guestParticipantId);
    assert.equal(powerupSnapshot.turnTimerRemainingMs, 30000);

    const turnEvents = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.ids.matchId
    );
    const turnStateEvent = turnEvents.find((event) => event.eventType === 'match.turn.state');
    const turnAdvanceEvent = turnEvents.find((event) => event.eventType === 'match.turn.advance');

    assert.equal(Boolean(turnStateEvent), true);
    assert.equal(turnStateEvent.payload.currentParticipantId, guestParticipantId);
    assert.equal(turnStateEvent.payload.turnId, 'turn-2');

    assert.equal(Boolean(turnAdvanceEvent), true);
    assert.equal(turnAdvanceEvent.payload.nextParticipantId, guestParticipantId);
    assert.equal(turnAdvanceEvent.payload.paused, false);
    assert.deepEqual(turnAdvanceEvent.payload.skippedParticipantIds, []);
  } finally {
    await harness.close();
  }
});
