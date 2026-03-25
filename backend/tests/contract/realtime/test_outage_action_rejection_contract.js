/* Purpose: Verify UC-40 outage rejections expose explicit reason and retry-condition semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('temporary outage action rejection returns 503 with required retry guidance', async () => {
  const harness = await createRealtimeMatchHarness();
  harness.context.realtimeMatch.services.realtimeMatchService.setServerAvailability({
    matchId: harness.matchId,
    status: 'temporarily_unavailable'
  });

  const response = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-outage',
      expectedVersion: 0
    },
    harness.headers.registered()
  );

  assert.equal(response.status, 503);
  assert.equal(response.body.validationStatus, 'rejected_unavailable');
  assert.equal(response.body.message, 'service temporarily unavailable');
  assert.equal(response.body.retryCondition, 'retry after service recovery is confirmed');
});
