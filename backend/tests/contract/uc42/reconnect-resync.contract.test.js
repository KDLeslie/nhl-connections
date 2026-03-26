/* Purpose: Validate UC-42 reconnect/resync and connection-state event payload contracts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('resync snapshots and connection-state feedback expose contract-required fields', () => {
  const harness = createUc42SyncHarness();
  const reconnecting = harness.services.reconnectOrchestratorService.noteDisconnect({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  harness.services.syncChannelRouter.publishConnectionState(harness.fixture.matchId, {
    connectionState: reconnecting.connectionState,
    eventType: 'connection_state_changed',
    matchId: harness.fixture.matchId,
    occurredAt: '2026-03-25T18:00:01.000Z',
    playerId: harness.fixture.participantId,
    reconnectWindowSeconds: 30,
    requiredAction: 'none',
    syncState: 'resyncing',
    syncStateReason: 'network_interruption'
  });
  const finalized = harness.services.reconnectOrchestratorService.finalizeReconnect({
    matchState: harness.state,
    playerId: harness.fixture.participantId
  });

  assert.equal(typeof finalized.snapshot.payload.matchId, 'string');
  assert.equal(typeof finalized.snapshot.payload.stateVersion, 'number');
  assert.equal(typeof finalized.snapshot.payload.turnOwnerId, 'string');
  assert.equal(typeof finalized.snapshot.payload.timerRemainingMs, 'number');
  assert.equal(typeof finalized.snapshot.payload.publishedAt, 'string');

  const event = harness.services.syncChannelRouter.listConnectionEvents(harness.fixture.matchId)[0];
  assert.equal(typeof event.payload.connectionState, 'string');
  assert.equal(typeof event.payload.syncState, 'string');
  assert.equal(typeof event.payload.syncStateReason, 'string');
  assert.equal(typeof event.payload.requiredAction, 'string');
  assert.equal(typeof event.payload.occurredAt, 'string');
});
