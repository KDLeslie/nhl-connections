/* Purpose: Verify AT-46-04 resync snapshot matches current authoritative state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchReconnect } from '../../../backend/tests/helpers/http.js';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-04 reconnect delivers resync snapshot with latest state', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService } = harness.context.disconnectHandling.services;
    const { matchEventPublisher } = harness.context.disconnectHandling.realtime;
    const { realtimeMatchService } = harness.context.realtimeMatch.services;
    const match = realtimeMatchService.getMatch(harness.matchId);

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    realtimeMatchService.updateMatchState(harness.matchId, {
      progressSummary: 'State advanced by opponent.',
      stateVersion: 4,
      timerRemainingMs: 12_345,
      turnOwnerParticipantId: harness.participantAId
    });

    await postMatchReconnect(
      harness.app,
      harness.matchId,
      {
        participantId: harness.participantBId,
        sessionId: 'session-uc46-b'
      },
      harness.participantBHeaders
    );

    const events = matchEventPublisher.listPublishedEvents({
      channel: 'sync',
      matchId: harness.matchId
    });
    const snapshotEvent = events.find((event) => event.eventType === 'resync_snapshot');
    assert.ok(snapshotEvent);
    assert.equal(snapshotEvent.payload.timerRemainingMs, 12_345);
    assert.equal(snapshotEvent.payload.stateVersion, 4);
    assert.equal(snapshotEvent.payload.turnOwnerParticipantId, harness.participantAId);
    assert.equal(snapshotEvent.payload.progressSummary, 'State advanced by opponent.');
  } finally {
    await harness.close();
  }
});
