/* Purpose: Verify UC-42 multi-turn broadcasts keep connected clients aligned and isolated by match. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('multi-turn turn/timer broadcasts stay aligned across observed turn boundaries', () => {
  const harness = createUc42SyncHarness();
  const firstTurn = harness.state.applyAuthoritativeUpdate({
    nextTurnOwnerId: 'participant-2',
    timerRemainingMs: 18_000,
    updatedAt: '2026-03-25T18:00:01.000Z'
  });
  const secondTurn = firstTurn.applyAuthoritativeUpdate({
    nextTurnOwnerId: harness.fixture.participantId,
    timerRemainingMs: 20_000,
    updatedAt: '2026-03-25T18:00:02.000Z'
  });

  harness.services.turnTimerBroadcastService.publishTurnChanged(harness.state, firstTurn);
  harness.services.turnTimerBroadcastService.publishTimerUpdated(firstTurn);
  harness.services.turnTimerBroadcastService.publishTurnChanged(firstTurn, secondTurn);
  harness.services.turnTimerBroadcastService.publishTimerUpdated(secondTurn);

  const events = harness.services.turnTimerBroadcastService.listPublishedEvents(harness.fixture.matchId);
  assert.equal(events.length, 4);
  assert.deepEqual(
    events.map((event) => event.eventType),
    ['turn_changed', 'timer_updated', 'turn_changed', 'timer_updated']
  );
  assert.equal(events.every((event) => event.matchId === harness.fixture.matchId), true);
});

test('match isolation prevents cross-match sync leakage', () => {
  const primary = createUc42SyncHarness({
    matchId: 'match-primary'
  });
  const secondary = createUc42SyncHarness({
    matchId: 'match-secondary'
  });

  primary.services.turnTimerBroadcastService.publishTimerUpdated(primary.state);
  secondary.services.turnTimerBroadcastService.publishTimerUpdated(secondary.state);

  assert.equal(primary.services.turnTimerBroadcastService.listPublishedEvents('match-primary').length, 1);
  assert.equal(primary.services.turnTimerBroadcastService.listPublishedEvents('match-secondary').length, 0);
});
