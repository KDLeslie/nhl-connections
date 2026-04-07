/* Purpose: Enforce role transition rules for registration success and failure paths. */
import { ROLES, promoteGuestToRegistered } from './roles.js';

/**
 * Resolve the caller role after registration processing.
 * @param {{ currentRole?: string, succeeded: boolean }} options
 */
export function resolveRegistrationRole({ currentRole = ROLES.GUEST_USER, succeeded }) {
  if (!succeeded) {
    return ROLES.GUEST_USER;
  }

  if (currentRole === ROLES.REGISTERED_USER) {
    return ROLES.REGISTERED_USER;
  }

  return promoteGuestToRegistered(currentRole);
}
