/* Purpose: Verify UC-42 reconnect and resync snapshot behavior restores the latest authoritative state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('reconnect flow returns a current resync snapshot inside the 30-second recovery window', () => {
  const harness = createUc42SyncHarness();
  harness.services.reconnectOrchestratorService.registerSession({
    lastAppliedVersion: 1,
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });

  const reconnecting = harness.services.reconnectOrchestratorService.noteDisconnect({
    detectedAt: '2026-03-25T18:00:00.000Z',
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  const nextState = harness.state.applyAuthoritativeUpdate({
    nextTurnOwnerId: 'participant-2',
    timerRemainingMs: 10_000,
    updatedAt: '2026-03-25T18:00:03.000Z'
  });
  const finalized = harness.services.reconnectOrchestratorService.finalizeReconnect({
    matchState: nextState,
    playerId: harness.fixture.participantId
  });

  assert.equal(reconnecting.connectionState, 'reconnecting');
  assert.equal(finalized.session.connectionState, 'connected');
  assert.equal(finalized.snapshot.payload.stateVersion, nextState.stateVersion);
  assert.equal(finalized.snapshot.payload.turnOwnerId, nextState.currentTurnOwnerId);
});
