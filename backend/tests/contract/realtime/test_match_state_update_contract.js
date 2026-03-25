/* Purpose: Verify UC-40 authoritative state-update event payloads preserve ordering and batching fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('authoritative state updates publish versioned payloads with batching metadata', async () => {
  const harness = await createRealtimeMatchHarness();

  const response = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-1',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest',
      summary: 'host moved',
      timerRemainingMs: 25000
    },
    harness.headers.registered()
  );

  assert.equal(response.status, 202);
  const events = harness.context.realtimeMatch.services.realtimeMatchService.listPublishedEvents(
    harness.matchId
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].eventType, 'authoritative_state_updated');
  assert.equal(events[0].payload.matchId, harness.matchId);
  assert.equal(events[0].payload.stateVersion, 1);
  assert.equal(events[0].payload.batched, false);
  assert.equal(events[0].payload.batchWindowMs, 0);
  assert.equal(events[0].payload.state.turnOwnerParticipantId, 'participant-guest');
});
