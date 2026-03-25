/* Purpose: Verify UC-40 operational-signal review responses expose filterable post-match data. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { getOperationalSignals, postRealtimeMatchResync } from '../../helpers/http.js';

test('operational-signals endpoint returns filterable review data', async () => {
  const harness = await createRealtimeMatchHarness();

  await postRealtimeMatchResync(
    harness.app,
    harness.matchId,
    {
      resyncDelayMs: 4200
    },
    harness.headers.guest()
  );

  const response = await getOperationalSignals(
    harness.app,
    harness.matchId,
    '?participantId=participant-guest&signalType=resync_delay',
    harness.headers.admin()
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.availableForPostMatchReview, true);
  assert.equal(response.body.signals.length, 1);
  assert.equal(response.body.signals[0].participantId, 'participant-guest');
  assert.equal(response.body.signals[0].signalType, 'resync_delay');
  assert.equal(response.body.signals[0].value, 4200);
});
