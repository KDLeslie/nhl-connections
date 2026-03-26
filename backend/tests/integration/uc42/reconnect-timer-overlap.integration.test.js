/* Purpose: Verify UC-42 timer expiry takes precedence over reconnect-window overlap for turn resolution. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('timer expiry resolves the turn as turn_lost_on_timeout even when reconnect state is still active', () => {
  const harness = createUc42SyncHarness();
  harness.services.reconnectOrchestratorService.registerSession({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  harness.services.reconnectOrchestratorService.noteDisconnect({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });

  const decision = harness.services.turnTimeoutOutcomeService.resolveOutcome({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId,
    timerExpiredAt: '2026-03-25T18:00:29.500Z',
    turnIndex: 3,
    wasConnectedAtExpiry: false
  });

  assert.equal(decision.outcome, 'turn_lost_on_timeout');
});
