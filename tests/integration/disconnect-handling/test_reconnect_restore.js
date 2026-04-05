/* Purpose: Verify AT-46-03 reconnect restores participant before timer expiry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchReconnect } from '../../../backend/tests/helpers/http.js';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('AT-46-03 reconnect restores participant and emits status updates', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDetectionService, connectionStatePolicy } =
      harness.context.disconnectHandling.services;
    const { connectionStatusGateway } = harness.context.disconnectHandling.realtime;
    const match = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
      harness.matchId
    );

    disconnectDetectionService.markDisconnected({
      match,
      participantId: harness.participantBId
    });

    const response = await postMatchReconnect(
      harness.app,
      harness.matchId,
      {
        participantId: harness.participantBId,
        sessionId: 'session-uc46-b'
      },
      harness.participantBHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.reconnectStatus, 'restored');

    const state = connectionStatePolicy.ensureState({
      matchId: harness.matchId,
      participantId: harness.participantBId
    });
    assert.equal(state.connectionState, 'connected');

    const events = connectionStatusGateway.listPublishedEvents(harness.matchId);
    const reconnectEvent = events.find((event) => event.payload.eventType === 'opponent_reconnected');
    assert.ok(reconnectEvent);
  } finally {
    await harness.close();
  }
});
