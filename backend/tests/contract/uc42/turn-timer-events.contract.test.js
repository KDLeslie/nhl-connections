/* Purpose: Validate UC-42 turn_changed and timer_updated event payload schemas. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('turn_changed and timer_updated events expose the required contract fields', () => {
  const harness = createUc42SyncHarness();
  const nextState = harness.state.applyAuthoritativeUpdate({
    nextTurnOwnerId: 'participant-2',
    timerRemainingMs: 18_000,
    updatedAt: '2026-03-25T18:00:01.000Z'
  });

  const turnChanged = harness.services.turnTimerBroadcastService.publishTurnChanged(harness.state, nextState);
  const timerUpdated = harness.services.turnTimerBroadcastService.publishTimerUpdated(nextState);

  for (const event of [turnChanged, timerUpdated]) {
    assert.equal(typeof event.matchId, 'string');
    assert.equal(typeof event.fromVersion, 'number');
    assert.equal(typeof event.toVersion, 'number');
    assert.equal(typeof event.turnOwnerId, 'string');
    assert.equal(typeof event.timerRemainingMs, 'number');
    assert.equal(typeof event.publishedAt, 'string');
  }
});
