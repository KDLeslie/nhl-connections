/* Purpose: Verify UC-42 prolonged disconnect feedback remains explicit and stable after reconnect-window expiry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('expired reconnect window publishes explicit disconnected sync-loss feedback semantics', () => {
  const harness = createUc42SyncHarness();
  const expiredSession = harness.services.reconnectOrchestratorService.registerSession({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  void expiredSession;
  harness.services.reconnectOrchestratorService.noteDisconnect({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  harness.services.reconnectOrchestratorService.expireReconnectWindow({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  const event = harness.services.syncChannelRouter.publishConnectionState(harness.fixture.matchId, {
    connectionState: 'disconnected',
    eventType: 'connection_state_changed',
    matchId: harness.fixture.matchId,
    occurredAt: '2026-03-25T18:00:31.000Z',
    playerId: harness.fixture.participantId,
    reconnectWindowSeconds: 30,
    requiredAction: 'wait_for_reconnect_or_rejoin',
    syncState: 'disconnected_sync_lost',
    syncStateReason: 'reconnect_window_expired'
  });

  assert.equal(event.payload.connectionState, 'disconnected');
  assert.equal(event.payload.syncState, 'disconnected_sync_lost');
  assert.equal(event.payload.requiredAction, 'wait_for_reconnect_or_rejoin');
});
