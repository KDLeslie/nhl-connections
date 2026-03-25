/* Purpose: Verify UC-40 authoritative updates propagate to subscribers and connected participants consistently. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('live updates propagate to all subscribers after a state change', async () => {
  const harness = await createRealtimeMatchHarness();
  const observed = [];
  const unsubscribeA =
    harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
      harness.matchId,
      (event) => observed.push(['a', event])
    );
  const unsubscribeB =
    harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
      harness.matchId,
      (event) => observed.push(['b', event])
    );

  await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-propagation',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest'
    },
    harness.headers.registered()
  );

  unsubscribeA();
  unsubscribeB();
  assert.equal(observed.length, 2);
  assert.equal(observed[0][1].eventType, 'authoritative_state_updated');
  assert.equal(observed[1][1].payload.state.turnOwnerParticipantId, 'participant-guest');
});
