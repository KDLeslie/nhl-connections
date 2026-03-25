/* Purpose: Verify UC-40 conflict responses and broadcast payloads follow first-valid-server-received semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('conflicting submissions return rejected_conflict and publish resolved outcome', async () => {
  const harness = await createRealtimeMatchHarness();

  await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-first',
      expectedVersion: 0
    },
    harness.headers.registered()
  );

  const response = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-second',
      expectedVersion: 0
    },
    harness.headers.registered()
  );

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected_conflict');
  assert.equal(response.body.winningActionId, 'action-first');

  const events = harness.context.realtimeMatch.services.realtimeMatchService.listPublishedEvents(
    harness.matchId
  );
  assert.equal(events.at(-1).eventType, 'action_conflict_resolved');
  assert.equal(events.at(-1).payload.winningActionId, 'action-first');
  assert.deepEqual(events.at(-1).payload.rejectedActionIds, ['action-second']);
});
