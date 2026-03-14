/* Purpose: Verify registration role helpers preserve guest state and allow only valid promotion. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveRegistrationRole } from '../../src/security/registration-role-guard.js';
import { ROLES, isGuestUser, promoteGuestToRegistered } from '../../src/security/roles.js';

test('role helpers identify guests and promote them on success', () => {
  assert.equal(isGuestUser(ROLES.GUEST_USER), true);
  assert.equal(isGuestUser(ROLES.ADMIN), false);
  assert.equal(promoteGuestToRegistered(ROLES.GUEST_USER), ROLES.REGISTERED_USER);
  assert.equal(
    resolveRegistrationRole({ currentRole: ROLES.GUEST_USER, succeeded: true }),
    ROLES.REGISTERED_USER
  );
  assert.equal(
    resolveRegistrationRole({ currentRole: ROLES.GUEST_USER, succeeded: false }),
    ROLES.GUEST_USER
  );
});

test('promoteGuestToRegistered rejects invalid source roles', () => {
  assert.throws(
    () => promoteGuestToRegistered(ROLES.ADMIN),
    /Role transition is only allowed from guest_user/u
  );
});
