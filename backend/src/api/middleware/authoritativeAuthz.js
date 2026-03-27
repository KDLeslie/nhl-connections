/* Purpose: Enforce explicit UC-43 RBAC rules for action and suspicious-audit endpoints. */
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';

/**
 * Create the authoritative authorization helpers.
 */
export function createAuthoritativeAuthz() {
  return {
    requireActionRole() {
      return (request, _response, next) => {
        try {
          if (![ROLES.GUEST_USER, ROLES.REGISTERED_USER].includes(request.matchActor?.role)) {
            throw new ApiError({
              errorCode: 'authoritative_action_forbidden',
              message: 'Only active registered or guest participants may submit authoritative actions.',
              status: 403
            });
          }
          next();
        } catch (error) {
          next(error);
        }
      };
    },
    requireAdminAuditRole() {
      return (request, _response, next) => {
        try {
          if (request.matchActor?.role !== ROLES.ADMIN) {
            throw new ApiError({
              errorCode: 'authoritative_audit_forbidden',
              message: 'Only admins may review suspicious action audits.',
              status: 403
            });
          }
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
