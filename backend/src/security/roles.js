/* Purpose: Centralize the RBAC role names and registration-safe role transitions. */

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  BACKEND_SERVICE: 'backend_service',
  GUEST_USER: 'guest_user',
  REGISTERED_USER: 'registered_user'
});

/**
 * Return true when the caller is in the guest role.
 * @param {string} role
 */
export function isGuestUser(role) {
  return role === ROLES.GUEST_USER;
}

/**
 * Promote a guest to the registered role after a successful registration flow.
 * @param {string} currentRole
 */
export function promoteGuestToRegistered(currentRole) {
  if (!isGuestUser(currentRole)) {
    throw new Error(`Role transition is only allowed from ${ROLES.GUEST_USER}.`);
  }

  return ROLES.REGISTERED_USER;
}
