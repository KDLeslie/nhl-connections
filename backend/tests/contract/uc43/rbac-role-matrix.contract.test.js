/* Purpose: Verify the UC-43 RBAC matrix for action submission and suspicious-audit review endpoints. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('registered and guest participants can submit actions while admin-only audit review stays restricted', async () => {
  const harness = await createUc43Harness();

  const registeredAction = await harness.postAction({
    actionId: 'registered-action'
  }, harness.headers.registered());
  const guestAction = await harness.postAction({
    actionId: 'guest-action'
  }, harness.headers.guest());
  const adminAction = await harness.postAction({
    actionId: 'admin-action'
  }, harness.headers.admin());
  const participantSummary = await harness.getSuspiciousAuditSummary(harness.headers.registered());
  const adminSummary = await harness.getSuspiciousAuditSummary(harness.headers.admin());

  assert.equal(registeredAction.status, 202);
  assert.equal(guestAction.status, 409);
  assert.equal(guestAction.body.validationStatus, 'rejected_out_of_turn');
  assert.equal(adminAction.status, 403);
  assert.equal(adminAction.body.errorCode, 'authoritative_action_forbidden');
  assert.equal(participantSummary.status, 403);
  assert.equal(participantSummary.body.errorCode, 'authoritative_audit_forbidden');
  assert.equal(adminSummary.status, 200);
});

