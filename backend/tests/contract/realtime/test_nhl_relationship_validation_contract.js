/* Purpose: Verify UC-40 action submission enforces canonical NHL relationship validation at receive time. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('canonical NHL validation failure rejects the action before application', async () => {
  const harness = await createRealtimeMatchHarness();

  const response = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-nhl-invalid',
      canonicalRelationshipValid: false,
      expectedVersion: 0,
      gameplayRuleValid: true
    },
    harness.headers.registered()
  );

  assert.equal(response.status, 422);
  assert.equal(response.body.validationStatus, 'rejected_invalid');
  assert.equal(response.body.evaluation.canonicalRelationshipValid, false);
});
