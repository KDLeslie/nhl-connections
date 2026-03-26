/* Purpose: Validate UC-42 structured loss-of-sync feedback semantics for connection-state events. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('connection-state feedback events include explicit sync-loss semantics', () => {
  const harness = createUc42SyncHarness();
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

  assert.equal(event.payload.syncState, 'disconnected_sync_lost');
  assert.equal(event.payload.syncStateReason, 'reconnect_window_expired');
  assert.equal(event.payload.requiredAction, 'wait_for_reconnect_or_rejoin');
});
