/* Purpose: Verify UC-40 invalid-action responses expose criteria-level receive-time rejection detail. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction } from '../../helpers/http.js';

test('invalid action responses include failed validity criteria', async () => {
  const harness = await createRealtimeMatchHarness();

  const response = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-invalid',
      canonicalRelationshipValid: false,
      expectedVersion: 0
    },
    harness.headers.registered()
  );

  assert.equal(response.status, 422);
  assert.equal(response.body.validationStatus, 'rejected_invalid');
  assert.equal(response.body.evaluation.valid, false);
  assert.equal(response.body.evaluation.canonicalRelationshipValid, false);
  assert.deepEqual(response.body.evaluation.reasons, ['canonical_relationship_invalid']);
});
