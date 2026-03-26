/* Purpose: Verify UC-42 stale updates are rejected and persistent desync policy is classified at the 3-second threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('stale out-of-order updates are ignored and persistent desync is observable', () => {
  const harness = createUc42SyncHarness({
    now: '2026-03-25T18:00:05.000Z'
  });

  const stale = harness.services.desyncDetectionService.reconcileIncomingEvent({
    lastAppliedVersion: 3,
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId,
    toVersion: 2
  });
  const classification = harness.services.desyncDetectionService.classifyIncident(
    harness.fixture.matchId,
    harness.fixture.participantId
  );

  assert.equal(stale.applied, false);
  assert.equal(stale.ignoredAsStale, true);
  assert.equal(classification.persistent, true);
  assert.equal(classification.incident.persistentDesyncThresholdMs, 3000);
});
