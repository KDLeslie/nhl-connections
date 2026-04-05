/* Purpose: Validate UC-46 reconnect requests against original participant identity. */
import { ROLES } from '../../security/roles.js';

/**
 * Create the reconnect identity guard.
 */
export function createReconnectIdentityGuard() {
  return {
    validate({ actor, participant }) {
      if (!participant || !actor) {
        return {
          allowed: false,
          reason: 'rejected_identity_mismatch'
        };
      }

      if (participant.role === ROLES.REGISTERED_USER) {
        return {
          allowed: participant.accountId && actor.accountId === participant.accountId,
          reason: 'rejected_identity_mismatch'
        };
      }

      if (participant.role === ROLES.GUEST_USER) {
        return {
          allowed: participant.guestSessionId && actor.guestSessionId === participant.guestSessionId,
          reason: 'rejected_identity_mismatch'
        };
      }

      return {
        allowed: false,
        reason: 'rejected_identity_mismatch'
      };
    }
  };
}
