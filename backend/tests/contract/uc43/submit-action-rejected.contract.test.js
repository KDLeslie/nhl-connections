/* Purpose: Verify the UC-43 invalid rejection contract includes reason, guidance, and no-partial-update flags. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('invalid action rejections include explicit guidance and stable no-partial-update fields', async () => {
  const harness = await createUc43Harness();

  const response = await harness.postAction({
    actionId: 'invalid-action',
    payload: 'not-an-object'
  }, harness.headers.registered());

  assert.equal(response.status, 422);
  assert.equal(response.body.validationStatus, 'rejected_invalid');
  assert.equal(response.body.reasonCode, 'action_payload_invalid');
  assert.equal(response.body.nextActionGuidance, 'refresh_state');
  assert.equal(response.body.stateChanged, false);
  assert.equal(response.body.partialStateApplied, false);
  assert.equal(response.body.clientFeedbackRequired, true);
});

